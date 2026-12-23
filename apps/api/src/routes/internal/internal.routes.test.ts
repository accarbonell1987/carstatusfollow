import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { errorHandler } from '../../middleware/error-handler.js';
import { AuthInMemoryRepository } from '../../repositories/auth/index.js';
import { AuthService } from '../../services/auth.service.js';

import { createInternalRoutes } from './internal.routes.js';

describe('POST /quotas/purge', () => {
  it('forgets every cached plan limit', async () => {
    const purge = vi.fn();

    const response = await createInternalRoutes({ planLimits: { purge } }).request(
      '/quotas/purge',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{"planId":"carstatus-basic"}',
      }
    );

    expect(response.status).toBe(200);
    expect(purge).toHaveBeenCalledOnce();
  });
});

describe('POST /entitlements/purge', () => {
  afterEach(() => {
    delete process.env['INTERNAL_API_TOKEN'];
  });

  const purgeRequest = (headers: Record<string, string> = {}) => ({
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify({ tenantId: 'tenant-1', productId: 'carstatus' }),
  });

  it('forgets the cached answer for the tenant the IAM names', async () => {
    const purge = vi.fn();

    const response = await createInternalRoutes({ entitlements: { purge } }).request(
      '/entitlements/purge',
      purgeRequest()
    );

    expect(response.status).toBe(200);
    expect(purge).toHaveBeenCalledWith('tenant-1');
  });

  it('rejects a call without the internal token when one is configured', async () => {
    process.env['INTERNAL_API_TOKEN'] = 'secret-1';
    const purge = vi.fn();
    const routes = createInternalRoutes({ entitlements: { purge } });
    routes.onError((error, c) => c.json({ code: error.name }, 401));

    const missing = await routes.request('/entitlements/purge', purgeRequest());
    const valid = await routes.request(
      '/entitlements/purge',
      purgeRequest({ 'x-internal-token': 'secret-1' })
    );

    expect(missing.status).toBe(401);
    expect(valid.status).toBe(200);
    expect(purge).toHaveBeenCalledTimes(1);
  });
});

describe('GET /usage', () => {
  afterEach(() => {
    delete process.env['INTERNAL_API_TOKEN'];
  });

  const summary = { generatedAt: new Date('2026-10-20T10:00:00Z'), shops: [] };

  it('hands the summary to a caller with the internal token', async () => {
    process.env['INTERNAL_API_TOKEN'] = 'secret-1';
    const getSummary = vi.fn().mockResolvedValue(summary);

    const response = await createInternalRoutes({ usage: { getSummary } }).request('/usage', {
      headers: { 'x-internal-token': 'secret-1' },
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      success: true,
      data: { generatedAt: '2026-10-20T10:00:00.000Z', shops: [] },
    });
  });

  it('stays closed when no internal token is configured, unlike the purge', async () => {
    const getSummary = vi.fn().mockResolvedValue(summary);
    const routes = createInternalRoutes({ usage: { getSummary } });
    routes.onError((error, c) => c.json({ code: error.name }, 401));

    const response = await routes.request('/usage');

    expect(response.status).toBe(401);
    expect(getSummary).not.toHaveBeenCalled();
  });
});

describe('GET and PATCH /feedback', () => {
  afterEach(() => {
    delete process.env['INTERNAL_API_TOKEN'];
  });

  const entry = {
    id: 'feedback-1',
    shopId: 'shop-1',
    shopName: 'Taller Uno',
    author: { kind: 'staff', id: 'user-1', name: 'Ana', email: 'ana@example.com', role: 'owner' },
    kind: 'idea',
    message: 'Sumar un filtro',
    page: '/orders',
    userAgent: null,
    appVersion: '2026.10.21.1',
    photoKey: null,
    photoUrl: null,
    status: 'new',
    createdAt: new Date('2026-10-21T10:00:00Z'),
  } as const;

  it('lists comments by status for a caller with the internal token', async () => {
    process.env['INTERNAL_API_TOKEN'] = 'secret-1';
    const list = vi.fn().mockResolvedValue([entry]);
    const routes = createInternalRoutes({ feedback: { list, setStatus: vi.fn() } });

    const response = await routes.request('/feedback?status=new', {
      headers: { 'x-internal-token': 'secret-1' },
    });

    expect(response.status).toBe(200);
    expect(list).toHaveBeenCalledWith({ status: 'new', limit: 200 });
    const body = (await response.json()) as { data: { createdAt: string }[] };
    expect(body.data[0]?.createdAt).toBe('2026-10-21T10:00:00.000Z');
  });

  it('marks a comment as seen or resolved, and refuses a status that does not exist', async () => {
    process.env['INTERNAL_API_TOKEN'] = 'secret-1';
    const setStatus = vi.fn().mockResolvedValue({ ...entry, status: 'resolved' });
    const routes = createInternalRoutes({ feedback: { list: vi.fn(), setStatus } });
    routes.onError((error, c) => c.json({ code: error.name }, 400));
    const patch = (status: string) =>
      routes.request('/feedback/feedback-1', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-internal-token': 'secret-1' },
        body: JSON.stringify({ status }),
      });

    const resolved = await patch('resolved');
    const unknown = await patch('archived');

    expect(resolved.status).toBe(200);
    expect(setStatus).toHaveBeenCalledWith('feedback-1', 'resolved');
    expect(unknown.status).toBe(400);
    expect(setStatus).toHaveBeenCalledTimes(1);
  });

  it('stays closed when no internal token is configured', async () => {
    const list = vi.fn();
    const routes = createInternalRoutes({ feedback: { list, setStatus: vi.fn() } });
    routes.onError((error, c) => c.json({ code: error.name }, 401));

    const response = await routes.request('/feedback');

    expect(response.status).toBe(401);
    expect(list).not.toHaveBeenCalled();
  });
});

describe('POST /shops/:tenantId/reset', () => {
  afterEach(() => {
    delete process.env['INTERNAL_API_TOKEN'];
  });

  const resetRequest = (body: unknown) => ({
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-internal-token': 'secret-1' },
    body: JSON.stringify(body),
  });

  it('empties the tenant shop with the name the SuperAdmin typed', async () => {
    process.env['INTERNAL_API_TOKEN'] = 'secret-1';
    const reset = vi
      .fn()
      .mockResolvedValue({ shopId: 'shop-1', shopName: 'Taller Uno', counts: {} });

    const response = await createInternalRoutes({ shopReset: { reset } }).request(
      '/shops/tenant-1/reset',
      resetRequest({ confirmName: 'Taller Uno' })
    );

    expect(response.status).toBe(200);
    expect(reset).toHaveBeenCalledWith('tenant-1', 'Taller Uno');
  });

  it('does not exist where resetting is not enabled', async () => {
    process.env['INTERNAL_API_TOKEN'] = 'secret-1';

    const response = await createInternalRoutes({}).request(
      '/shops/tenant-1/reset',
      resetRequest({ confirmName: 'Taller Uno' })
    );

    expect(response.status).toBe(404);
  });

  it('stays closed when no internal token is configured', async () => {
    const reset = vi.fn();
    const routes = createInternalRoutes({ shopReset: { reset } });
    routes.onError((error, c) => c.json({ code: error.name }, 401));

    const response = await routes.request('/shops/tenant-1/reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirmName: 'Taller Uno' }),
    });

    expect(response.status).toBe(401);
    expect(reset).not.toHaveBeenCalled();
  });
});

describe('POST /users/:iamUserId/identity', () => {
  let repository: AuthInMemoryRepository;

  beforeEach(() => {
    process.env['INTERNAL_API_TOKEN'] = 'secret-1';
    repository = new AuthInMemoryRepository();
    repository.users.push({
      id: 'user-1',
      iamUserId: 'iam-ana',
      email: 'ana@taller.com',
      name: 'Ana',
    });
  });

  afterEach(() => {
    delete process.env['INTERNAL_API_TOKEN'];
  });

  const identityRoutes = () => {
    const identity = new AuthService(repository, {
      verifyAccessToken: () => Promise.resolve(null),
      getIdentity: () => Promise.resolve(null),
    });
    const routes = createInternalRoutes({ identity });
    routes.onError(errorHandler);
    return routes;
  };

  const post = (
    iamUserId: string,
    body: unknown,
    headers: Record<string, string> = { 'x-internal-token': 'secret-1' }
  ) =>
    identityRoutes().request(`/users/${iamUserId}/identity`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
    });

  it('updates the email and name of the user the IAM names', async () => {
    const response = await post('iam-ana', { email: ' Ana@Nuevo.com ', fullName: 'Ana María' });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      success: true,
      data: { iamUserId: 'iam-ana', email: 'ana@nuevo.com', name: 'Ana María' },
    });
    expect(repository.users[0]).toMatchObject({ email: 'ana@nuevo.com', name: 'Ana María' });
  });

  it('rejects a call without the internal token', async () => {
    const response = await post('iam-ana', { email: 'ana@nuevo.com', fullName: 'Ana' }, {});

    expect(response.status).toBe(401);
    expect(repository.users[0]?.email).toBe('ana@taller.com');
  });

  it('answers USER_NOT_FOUND for an IAM user CarStatus has never seen', async () => {
    const response = await post('iam-nadie', { email: 'x@y.com', fullName: 'X' });

    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ error: { code: 'USER_NOT_FOUND' } });
  });

  it.each([
    ['an invalid email', { email: 'not-an-email', fullName: 'Ana' }],
    ['an email over 254 characters', { email: `${'a'.repeat(250)}@x.com`, fullName: 'Ana' }],
    ['a blank name', { email: 'ana@nuevo.com', fullName: '   ' }],
    ['a missing name', { email: 'ana@nuevo.com' }],
  ])('refuses %s without touching the user', async (_label, body) => {
    const response = await post('iam-ana', body);

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
    expect(repository.users[0]).toMatchObject({ email: 'ana@taller.com', name: 'Ana' });
  });
});

describe('GET /home-summary', () => {
  afterEach(() => {
    delete process.env['INTERNAL_API_TOKEN'];
  });

  const summary = { metrics: [], items: [], shortcuts: [] };
  const path =
    '/home-summary?tenantId=tenant-1&userId=user-1&role=User&productRoles=front_desk&modules=carstatus-workshop,carstatus-portal';

  it('reads who is asking and answers their summary', async () => {
    process.env['INTERNAL_API_TOKEN'] = 'secret-1';
    const getSummary = vi.fn().mockResolvedValue(summary);

    const response = await createInternalRoutes({ homeSummary: { getSummary } }).request(path, {
      headers: { 'x-internal-token': 'secret-1' },
    });

    expect(await response.json()).toEqual({ success: true, data: summary });
    expect(getSummary).toHaveBeenCalledWith({
      tenantId: 'tenant-1',
      tenantRole: 'User',
      productRoles: ['front_desk'],
      moduleIds: ['carstatus-workshop', 'carstatus-portal'],
    });
  });

  it('stays closed when the deploy has no internal token', async () => {
    const getSummary = vi.fn();
    const routes = createInternalRoutes({ homeSummary: { getSummary } });
    routes.onError(errorHandler);

    expect((await routes.request(path)).status).toBe(401);
    expect(getSummary).not.toHaveBeenCalled();
  });
});
