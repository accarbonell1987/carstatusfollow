import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { IamIdentity } from '../../domain/auth.js';
import { errorHandler } from '../../middleware/error-handler.js';
import { AuthInMemoryRepository } from '../../repositories/auth/index.js';
import { AuthService } from '../../services/auth.service.js';
import { createTestIam } from '../../test-support/test-iam.js';

import { createAuthRoutes } from './auth.routes.js';

const IDENTITY: IamIdentity = { email: 'ana@taller.com', name: 'Ana', tenantName: 'Taller Centro' };

describe('GET /me', () => {
  let repository: AuthInMemoryRepository;
  let iam: Awaited<ReturnType<typeof createTestIam>>;
  let getIdentity: ReturnType<typeof vi.fn<(token: string) => Promise<IamIdentity | null>>>;

  beforeEach(async () => {
    repository = new AuthInMemoryRepository();
    repository.shops.push({ id: 'shop-1', tenantId: 'tenant-1', name: 'Taller', slug: 'centro' });
    repository.users.push({
      id: 'user-1',
      iamUserId: 'iam-ana',
      email: 'ana@taller.com',
      name: 'Ana',
    });
    repository.memberships.push({ userId: 'user-1', shopId: 'shop-1', role: 'owner' });
    iam = await createTestIam();
    getIdentity = vi
      .fn<(token: string) => Promise<IamIdentity | null>>()
      .mockResolvedValue(IDENTITY);
  });

  const getMe = async () => {
    const routes = createAuthRoutes(
      new AuthService(repository, { verifyAccessToken: iam.verifyAccessToken, getIdentity })
    );
    routes.onError(errorHandler);
    const token = await iam.signAccessToken({
      sub: 'iam-ana',
      tenantUuid: 'tenant-1',
      tenantSlug: 'centro',
      role: 'TenantAdmin',
    });
    return routes.request('/me', { headers: { Authorization: `Bearer ${token}` } });
  };

  it('copies the email and name the IAM reports now, matched by the IAM user id', async () => {
    getIdentity.mockResolvedValue({
      email: 'Ana.Perez@Nuevo.com',
      name: 'Ana Pérez',
      tenantName: 'Taller Centro',
    });
    // getProfile answers from what tests arrange; the sync is checked on the stored user.
    repository.profiles.push({
      user: { id: 'user-1', email: 'ana.perez@nuevo.com', name: 'Ana Pérez' },
      shop: { id: 'shop-1', name: 'Taller Centro', slug: 'centro', currency: 'PYG', logoUrl: null },
      role: 'owner',
    });

    const response = await getMe();

    expect(response.status).toBe(200);
    expect(repository.users[0]).toMatchObject({
      iamUserId: 'iam-ana',
      email: 'ana.perez@nuevo.com',
      name: 'Ana Pérez',
    });
    expect(repository.shops[0]?.name).toBe('Taller Centro');
  });

  it('still answers when the IAM cannot be reached, keeping the copy', async () => {
    getIdentity.mockRejectedValue(new Error('IAM down'));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    repository.profiles.push({
      user: { id: 'user-1', email: 'ana@taller.com', name: 'Ana' },
      shop: { id: 'shop-1', name: 'Taller', slug: 'centro', currency: 'PYG', logoUrl: null },
      role: 'owner',
    });

    const response = await getMe();

    expect(response.status).toBe(200);
    expect(repository.users[0]).toMatchObject({ email: 'ana@taller.com', name: 'Ana' });
    warn.mockRestore();
  });
});
