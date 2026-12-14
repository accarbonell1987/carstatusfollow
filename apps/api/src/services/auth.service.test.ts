import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { IamIdentity } from '../domain/auth.js';
import { getRoleFromClaims } from '../domain/auth.js';
import type { PlanModule } from '../domain/plan.js';
import { EntitlementRequiredError, PlanUserLimitError, UserNotFoundError } from '../errors.js';
import { AuthInMemoryRepository } from '../repositories/auth/index.js';
import { createTestIam } from '../test-support/test-iam.js';

import { AuthService } from './auth.service.js';

const IDENTITY: IamIdentity = { email: 'ana@taller.com', name: 'Ana', tenantName: 'Taller Centro' };

describe('AuthService (core-platform IAM tokens)', () => {
  let repository: AuthInMemoryRepository;
  let getIdentity: ReturnType<typeof vi.fn<(token: string) => Promise<IamIdentity | null>>>;
  let iam: Awaited<ReturnType<typeof createTestIam>>;
  let service: AuthService;

  beforeEach(async () => {
    repository = new AuthInMemoryRepository();
    getIdentity = vi
      .fn<(token: string) => Promise<IamIdentity | null>>()
      .mockResolvedValue(IDENTITY);
    iam = await createTestIam();
    service = new AuthService(repository, {
      verifyAccessToken: iam.verifyAccessToken,
      getIdentity,
    });
  });

  it('creates the shop of a new tenant and its first user from the IAM identity', async () => {
    const token = await iam.signAccessToken({
      sub: 'iam-ana',
      tenantUuid: 'tenant-1',
      tenantSlug: 'centro',
      role: 'TenantAdmin',
    });

    const context = await service.authenticate(token);

    expect(getIdentity).toHaveBeenCalledWith(token);
    expect(repository.shops).toEqual([
      { id: 'shop-1', tenantId: 'tenant-1', name: 'Taller Centro', slug: 'centro' },
    ]);
    expect(repository.users).toEqual([
      { id: 'user-1', iamUserId: 'iam-ana', email: 'ana@taller.com', name: 'Ana' },
    ]);
    expect(context).toEqual({
      sessionId: 'token-1',
      userId: 'user-1',
      shopId: 'shop-1',
      role: 'owner',
      modules: ['workshop', 'portal', 'maintenance', 'repairs'],
    });
  });

  it('resolves a known member without asking the IAM again', async () => {
    const first = await iam.signAccessToken({
      sub: 'iam-ana',
      tenantUuid: 'tenant-1',
      tenantSlug: 'centro',
      role: 'TenantAdmin',
    });
    await service.authenticate(first);
    getIdentity.mockClear();

    const second = await iam.signAccessToken({
      sub: 'iam-ana',
      tenantUuid: 'tenant-1',
      tenantSlug: 'centro',
      role: 'TenantAdmin',
    });
    const context = await service.authenticate(second);

    expect(getIdentity).not.toHaveBeenCalled();
    expect(context).toMatchObject({ userId: 'user-1', shopId: 'shop-1', role: 'owner' });
  });

  it('keeps two tenants in two shops', async () => {
    const tokenA = await iam.signAccessToken({
      sub: 'iam-ana',
      tenantUuid: 'tenant-1',
      tenantSlug: 'centro',
    });
    const tokenB = await iam.signAccessToken({
      sub: 'iam-beto',
      tenantUuid: 'tenant-2',
      tenantSlug: 'norte',
    });

    const contextA = await service.authenticate(tokenA);
    const contextB = await service.authenticate(tokenB);

    expect(contextA?.shopId).not.toBe(contextB?.shopId);
  });

  it('applies a role changed in the hub on the next token', async () => {
    const asAdvisor = await iam.signAccessToken({
      sub: 'iam-ana',
      tenantUuid: 'tenant-1',
      tenantSlug: 'centro',
      productRoles: { carstatus: ['front_desk'] },
    });
    await service.authenticate(asAdvisor);

    const asOwner = await iam.signAccessToken({
      sub: 'iam-ana',
      tenantUuid: 'tenant-1',
      tenantSlug: 'centro',
      productRoles: { carstatus: ['owner'] },
    });
    const context = await service.authenticate(asOwner);

    expect(context?.role).toBe('owner');
    expect(repository.memberships[0]?.role).toBe('owner');
  });

  it.each([
    [
      'a token signed by another key',
      async () => {
        const other = await createTestIam();
        return other.signAccessToken({
          sub: 'iam-ana',
          tenantUuid: 'tenant-1',
          tenantSlug: 'centro',
        });
      },
    ],
    [
      'an expired token',
      () =>
        iam.signAccessToken({
          sub: 'iam-ana',
          tenantUuid: 'tenant-1',
          tenantSlug: 'centro',
          expiresIn: '-1m',
        }),
    ],
    [
      'a token from another issuer',
      () =>
        iam.signAccessToken({
          sub: 'iam-ana',
          tenantUuid: 'tenant-1',
          tenantSlug: 'centro',
          issuer: 'https://evil.test',
        }),
    ],
    ['a token that is not a JWT', () => Promise.resolve('opaque-token')],
    [
      'a token that never expires',
      () =>
        iam.signAccessToken({
          sub: 'iam-ana',
          tenantUuid: 'tenant-1',
          tenantSlug: 'centro',
          expiresIn: null,
        }),
    ],
  ])('rejects %s without touching the shop', async (_label, makeToken) => {
    const context = await service.authenticate(await makeToken());

    expect(context).toBeNull();
    expect(repository.shops).toEqual([]);
    expect(getIdentity).not.toHaveBeenCalled();
  });

  it('gives a shop created on first sign-in the starter catalog, once', async () => {
    const onShopCreated = vi
      .fn<(shopId: string) => Promise<unknown>>()
      .mockResolvedValue(undefined);
    service = new AuthService(repository, {
      verifyAccessToken: iam.verifyAccessToken,
      getIdentity,
      onShopCreated,
    });
    const owner = await iam.signAccessToken({
      sub: 'iam-ana',
      tenantUuid: 'tenant-1',
      tenantSlug: 'centro',
      role: 'TenantAdmin',
    });
    const advisor = await iam.signAccessToken({
      sub: 'iam-beto',
      tenantUuid: 'tenant-1',
      tenantSlug: 'centro',
    });

    await service.authenticate(owner);
    await service.authenticate(advisor);

    expect(onShopCreated).toHaveBeenCalledTimes(1);
    expect(onShopCreated).toHaveBeenCalledWith('shop-1');
  });

  it('rejects a new user when the IAM does not recognise the token', async () => {
    getIdentity.mockResolvedValue(null);
    const token = await iam.signAccessToken({
      sub: 'iam-ana',
      tenantUuid: 'tenant-1',
      tenantSlug: 'centro',
    });

    expect(await service.authenticate(token)).toBeNull();
    expect(repository.shops).toEqual([]);
  });
});

describe('AuthService — shop name from the organization', () => {
  it('renames the shop after the organization, as the IAM reports it now', async () => {
    const repository = new AuthInMemoryRepository();
    const iam = await createTestIam();
    const getIdentity = vi
      .fn<(token: string) => Promise<IamIdentity | null>>()
      .mockResolvedValueOnce(IDENTITY)
      .mockResolvedValueOnce({ ...IDENTITY, tenantName: 'Taller Centro Norte' });
    const service = new AuthService(repository, {
      verifyAccessToken: iam.verifyAccessToken,
      getIdentity,
    });
    const token = await iam.signAccessToken({
      sub: 'iam-ana',
      tenantUuid: 'tenant-1',
      tenantSlug: 'centro',
    });
    const context = await service.authenticate(token);
    if (!context) {
      throw new Error('expected a signed-in context');
    }

    await service.syncIdentity(context, token);

    expect(repository.shops[0]?.name).toBe('Taller Centro Norte');
  });

  it('leaves the name as it is when the IAM does not answer', async () => {
    const repository = new AuthInMemoryRepository();
    const iam = await createTestIam();
    const getIdentity = vi
      .fn<(token: string) => Promise<IamIdentity | null>>()
      .mockResolvedValueOnce(IDENTITY)
      .mockResolvedValueOnce(null);
    const service = new AuthService(repository, {
      verifyAccessToken: iam.verifyAccessToken,
      getIdentity,
    });
    const token = await iam.signAccessToken({
      sub: 'iam-ana',
      tenantUuid: 'tenant-1',
      tenantSlug: 'centro',
    });
    const context = await service.authenticate(token);
    if (!context) {
      throw new Error('expected a signed-in context');
    }

    await service.syncIdentity(context, token);

    expect(repository.shops[0]?.name).toBe('Taller Centro');
  });
});

describe('AuthService — email and name follow the IAM', () => {
  let repository: AuthInMemoryRepository;
  let iam: Awaited<ReturnType<typeof createTestIam>>;
  let getIdentity: ReturnType<typeof vi.fn<(token: string) => Promise<IamIdentity | null>>>;
  let service: AuthService;

  beforeEach(async () => {
    repository = new AuthInMemoryRepository();
    iam = await createTestIam();
    getIdentity = vi
      .fn<(token: string) => Promise<IamIdentity | null>>()
      .mockResolvedValue(IDENTITY);
    service = new AuthService(repository, {
      verifyAccessToken: iam.verifyAccessToken,
      getIdentity,
    });
  });

  const tokenFor = (email?: string) =>
    iam.signAccessToken({ sub: 'iam-ana', tenantUuid: 'tenant-1', tenantSlug: 'centro', email });

  const signIn = async (email?: string) => {
    const context = await service.authenticate(await tokenFor(email));
    if (!context) {
      throw new Error('expected a signed-in context');
    }
    return context;
  };

  it('copies the email and name /auth/me reports now when the app opens', async () => {
    const context = await signIn();
    getIdentity.mockResolvedValue({
      email: '  Ana.Nueva@Taller.com ',
      name: 'Ana María',
      tenantName: 'Taller Centro',
    });
    const updateUserIdentity = vi.spyOn(repository, 'updateUserIdentity');

    await service.syncIdentity(context, await tokenFor());

    expect(updateUserIdentity).toHaveBeenCalledWith('user-1', {
      email: 'ana.nueva@taller.com',
      name: 'Ana María',
    });
    expect(repository.users[0]).toMatchObject({ email: 'ana.nueva@taller.com', name: 'Ana María' });
  });

  it('writes nothing when /auth/me reports what is already kept', async () => {
    const context = await signIn();
    const updateUserIdentity = vi.spyOn(repository, 'updateUserIdentity');

    await service.syncIdentity(context, await tokenFor());

    expect(updateUserIdentity).not.toHaveBeenCalled();
  });

  it('takes the email claim of the token when it differs from the one kept', async () => {
    await signIn();
    const updateUserIdentity = vi.spyOn(repository, 'updateUserIdentity');

    await signIn('ANA@nuevo.com');

    expect(updateUserIdentity).toHaveBeenCalledWith('user-1', { email: 'ana@nuevo.com' });
    expect(repository.users[0]?.email).toBe('ana@nuevo.com');
  });

  it('does not write when the email claim matches, whatever its case', async () => {
    await signIn();
    const updateUserIdentity = vi.spyOn(repository, 'updateUserIdentity');

    await signIn('Ana@Taller.com');
    await signIn();

    expect(updateUserIdentity).not.toHaveBeenCalled();
  });

  it('lets the person in when the new email cannot be written', async () => {
    await signIn();
    vi.spyOn(repository, 'updateUserIdentity').mockRejectedValue(new Error('database down'));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    expect(await signIn('ana@nuevo.com')).toMatchObject({ userId: 'user-1' });
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });

  it('updates a person by their IAM id on the IAM call', async () => {
    await signIn();

    const user = await service.updateIdentity('iam-ana', { email: 'Ana@Otro.com', name: 'Ana P.' });

    expect(user).toEqual({ id: 'user-1', email: 'ana@otro.com', name: 'Ana P.' });
    expect(repository.users[0]).toMatchObject({ email: 'ana@otro.com', name: 'Ana P.' });
  });

  it('refuses the IAM call for a person who never opened CarStatus', async () => {
    await expect(
      service.updateIdentity('iam-nadie', { email: 'x@y.com', name: 'X' })
    ).rejects.toBeInstanceOf(UserNotFoundError);
  });
});

describe('AuthService — CarStatus entitlement', () => {
  it('refuses a tenant without an active CarStatus plan, before touching the shop', async () => {
    const repository = new AuthInMemoryRepository();
    const iam = await createTestIam();
    const getModules = vi.fn<(tenantId: string) => Promise<PlanModule[]>>().mockResolvedValue([]);
    const service = new AuthService(repository, {
      verifyAccessToken: iam.verifyAccessToken,
      getIdentity: () => Promise.resolve(IDENTITY),
      getModules,
    });
    const token = await iam.signAccessToken({
      sub: 'iam-ana',
      tenantUuid: 'tenant-1',
      tenantSlug: 'centro',
    });

    await expect(service.authenticate(token)).rejects.toThrow(EntitlementRequiredError);
    expect(getModules).toHaveBeenCalledWith('tenant-1');
    expect(repository.shops).toEqual([]);
  });

  it('lets an entitled tenant in, carrying what its plan includes', async () => {
    const iam = await createTestIam();
    const service = new AuthService(new AuthInMemoryRepository(), {
      verifyAccessToken: iam.verifyAccessToken,
      getIdentity: () => Promise.resolve(IDENTITY),
      getModules: () => Promise.resolve(['workshop', 'portal']),
    });
    const token = await iam.signAccessToken({
      sub: 'iam-ana',
      tenantUuid: 'tenant-1',
      tenantSlug: 'centro',
    });

    expect(await service.authenticate(token)).toMatchObject({
      shopId: 'shop-1',
      modules: ['workshop', 'portal'],
    });
  });
});

describe('AuthService plan user cap', () => {
  let repository: AuthInMemoryRepository;
  let iam: Awaited<ReturnType<typeof createTestIam>>;
  let service: AuthService;

  beforeEach(async () => {
    repository = new AuthInMemoryRepository();
    iam = await createTestIam();
    service = new AuthService(repository, {
      verifyAccessToken: iam.verifyAccessToken,
      getIdentity: () => Promise.resolve(IDENTITY),
      getUserLimit: () => Promise.resolve(2),
    });
  });

  const signIn = async (sub: string, role = 'User') =>
    service.authenticate(
      await iam.signAccessToken({ sub, tenantUuid: 'tenant-1', tenantSlug: 'centro', role })
    );

  it('turns away a new person past the cap and keeps the ones already in', async () => {
    await signIn('iam-ana');
    await signIn('iam-beto');

    await expect(signIn('iam-carla')).rejects.toBeInstanceOf(PlanUserLimitError);
    expect(repository.memberships).toHaveLength(2);
    expect(await signIn('iam-beto')).toMatchObject({ userId: 'user-2' });
  });

  it('always lets the organization admin in', async () => {
    await signIn('iam-ana');
    await signIn('iam-beto');

    expect(await signIn('iam-duena', 'TenantAdmin')).toMatchObject({ role: 'owner' });
  });

  it('caps nothing when the plan has no limit', async () => {
    service = new AuthService(repository, {
      verifyAccessToken: iam.verifyAccessToken,
      getIdentity: () => Promise.resolve(IDENTITY),
      getUserLimit: () => Promise.resolve(undefined),
    });
    await signIn('iam-ana');
    await signIn('iam-beto');

    expect(await signIn('iam-carla')).toMatchObject({ userId: 'user-3' });
  });
});

describe('getRoleFromClaims', () => {
  it.each([
    [{ tenantRole: 'TenantAdmin', productRoles: [] }, 'owner'],
    [{ tenantRole: 'SuperAdmin', productRoles: ['front_desk'] }, 'owner'],
    [{ tenantRole: 'User', productRoles: ['front_desk'] }, 'front_desk'],
    [{ tenantRole: 'User', productRoles: ['owner'] }, 'owner'],
    // The dropped mechanic role, or none at all, makes a service advisor.
    [{ tenantRole: 'User', productRoles: ['content-editor', 'mechanic'] }, 'front_desk'],
    [{ tenantRole: 'User', productRoles: [] }, 'front_desk'],
  ] as const)('maps %o to %s', (claims, role) => {
    expect(
      getRoleFromClaims({ tenantRole: claims.tenantRole, productRoles: [...claims.productRoles] })
    ).toBe(role);
  });
});
