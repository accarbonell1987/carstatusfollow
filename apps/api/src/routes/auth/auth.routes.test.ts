import { beforeEach, describe, expect, it } from 'vitest';

import { createApp } from '../../app.js';
import { hashPassword } from '../../lib/password.js';
import { AuthInMemoryRepository } from '../../repositories/auth/index.js';
import { StaffInMemoryRepository } from '../../repositories/staff/index.js';
import { AccountService } from '../../services/account.service.js';
import { AuthService } from '../../services/auth.service.js';
import { StaffService } from '../../services/staff.service.js';
import { createInMemoryServices } from '../../test-support/create-in-memory-services.js';

// Drives the real HTTP layer: validation hook, middleware, envelope and error handler.

interface Envelope {
  success: boolean;
  data?: Record<string, unknown>;
  error?: { code: string };
}

describe('auth routes', () => {
  let app: ReturnType<typeof createApp>;

  const post = (path: string, body: unknown, token?: string) =>
    app.request(path, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
    });

  const login = async () => {
    const response = await post('/api/auth/login', {
      email: 'owner@example.com',
      password: 'secret-password',
    });
    const body = (await response.json()) as Envelope;
    return body.data as { accessToken: string; refreshToken: string };
  };

  beforeEach(async () => {
    const repository = new AuthInMemoryRepository();
    repository.users.push({
      id: 'user-1',
      email: 'owner@example.com',
      name: 'Owner',
      passwordHash: await hashPassword('secret-password'),
      memberships: [{ shopId: 'shop-1', role: 'owner' }],
    });
    repository.profiles.push({
      user: { id: 'user-1', email: 'owner@example.com', name: 'Owner' },
      shop: { id: 'shop-1', name: 'Taller', slug: 'taller', currency: 'ARS', logoUrl: null },
      role: 'owner',
    });
    const authService = new AuthService(repository, {
      accessTokenTtlSeconds: 900,
      refreshTokenTtlDays: 30,
    });
    const { repositories: _repositories, ...services } = createInMemoryServices();
    const staffRepository = new StaffInMemoryRepository(repository);
    app = createApp({
      authService,
      ...services,
      staffService: new StaffService(staffRepository),
      accountService: new AccountService(staffRepository),
      corsOrigin: '*',
      isLoggingEnabled: false,
    });
  });

  it('signs in and returns the token pair in the envelope', async () => {
    const response = await post('/api/auth/login', {
      email: 'owner@example.com',
      password: 'secret-password',
    });
    const body = (await response.json()) as Envelope;

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.data).toMatchObject({ expiresIn: 900 });
  });

  it('answers wrong credentials with a stable error code', async () => {
    const response = await post('/api/auth/login', {
      email: 'owner@example.com',
      password: 'nope',
    });

    expect(response.status).toBe(401);
    expect(((await response.json()) as Envelope).error?.code).toBe('INVALID_CREDENTIALS');
  });

  it('rejects a malformed body through the validation hook', async () => {
    const response = await post('/api/auth/login', { email: 'not-an-email' });

    expect(response.status).toBe(400);
    expect(((await response.json()) as Envelope).error?.code).toBe('VALIDATION_ERROR');
  });

  it('returns the profile for a valid bearer token', async () => {
    const { accessToken } = await login();
    const response = await app.request('/api/auth/me', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const body = (await response.json()) as Envelope;

    expect(response.status).toBe(200);
    expect(body.data).toMatchObject({ role: 'owner', shop: { slug: 'taller' } });
  });

  it('rejects /me without a token', async () => {
    const response = await app.request('/api/auth/me');

    expect(response.status).toBe(401);
    expect(((await response.json()) as Envelope).error?.code).toBe('UNAUTHORIZED');
  });

  it('refreshes and then logs out', async () => {
    const { refreshToken } = await login();
    const refreshed = (await (
      await post('/api/auth/refresh', { refreshToken })
    ).json()) as Envelope;
    const { accessToken } = refreshed.data as { accessToken: string };

    const logoutResponse = await post('/api/auth/logout', {}, accessToken);
    expect(logoutResponse.status).toBe(200);

    const after = await app.request('/api/auth/me', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(after.status).toBe(401);
  });
});
