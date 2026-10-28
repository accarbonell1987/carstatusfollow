import { createApp } from '../app.js';
import type { MembershipRole } from '../domain/auth.js';
import { PLAN_MODULES, type PlanLimits, type PlanModule } from '../domain/plan.js';
import type { PlatformAi } from '../domain/platform-ai.js';
import { AuthInMemoryRepository } from '../repositories/auth/index.js';
import { AuthService } from '../services/auth.service.js';

import { createInMemoryServices } from './create-in-memory-services.js';
import { createTestIam } from './test-iam.js';

const STAFF: { email: string; shopId: string; role: MembershipRole }[] = [
  { email: 'owner@shop-1.test', shopId: 'shop-1', role: 'owner' },
  { email: 'desk@shop-1.test', shopId: 'shop-1', role: 'front_desk' },
  { email: 'owner@shop-2.test', shopId: 'shop-2', role: 'owner' },
];

/**
 * The real app over in-memory repositories, with one user per role in `shop-1` and an owner
 * in `shop-2`, so tests can drive HTTP end to end and check shop isolation. Each shop is a
 * core-platform tenant and each user signs in with a token from a test IAM, which goes
 * through the same verifier production uses. Both tenants' plan holds `modules`, all of
 * them unless a test says otherwise, and caps what `planLimits` says (nothing by default).
 */
export async function createTestApp({
  now,
  modules = PLAN_MODULES,
  planLimits,
  platformAi,
}: {
  now?: (() => Date) | undefined;
  modules?: readonly PlanModule[] | undefined;
  planLimits?: PlanLimits | undefined;
  platformAi?: PlatformAi | undefined;
} = {}) {
  const iam = await createTestIam();
  const authRepository = new AuthInMemoryRepository();
  authRepository.shops.push(
    { id: 'shop-1', tenantId: 'tenant-shop-1', name: 'Shop 1', slug: 'shop-1' },
    { id: 'shop-2', tenantId: 'tenant-shop-2', name: 'Shop 2', slug: 'shop-2' }
  );
  STAFF.forEach(({ email, shopId, role }, index) => {
    const userId = `user-${String(index + 1)}`;
    authRepository.users.push({ id: userId, iamUserId: `iam-${userId}`, email, name: email });
    authRepository.memberships.push({ userId, shopId, role });
  });

  const { repositories, ...services } = createInMemoryServices({
    now,
    modules,
    staff: authRepository,
    planLimits,
    platformAi,
  });
  const authService = new AuthService(authRepository, {
    verifyAccessToken: iam.verifyAccessToken,
    getIdentity: () => Promise.resolve(null),
    getModules: () => Promise.resolve([...modules]),
    onAuthenticated: ({ shopId, userId }) => {
      services.usageService.trackActivity(shopId, 'staff', userId);
    },
  });
  const app = createApp({
    authService,
    ...services,
    corsOrigin: '*',
    isLoggingEnabled: false,
  });

  /** A token the hub would hand this user: owners are tenant admins, the rest carry their CarStatus role. */
  const accessTokenFor = (email: string) => {
    const index = STAFF.findIndex((member) => member.email === email);
    const member = STAFF[index];
    if (!member) {
      throw new Error(`No test user ${email}`);
    }
    return iam.signAccessToken({
      sub: `iam-user-${String(index + 1)}`,
      tenantUuid: `tenant-${member.shopId}`,
      tenantSlug: member.shopId,
      role: member.role === 'owner' ? 'TenantAdmin' : 'User',
      productRoles: { carstatus: [member.role] },
    });
  };

  /** Signs in and returns a function that calls the API as that user. */
  const signInAs = async (email: string) => {
    const accessToken = await accessTokenFor(email);
    return async (method: string, path: string, body?: unknown) => {
      const result = await app.request(path, {
        method,
        headers: {
          Authorization: `Bearer ${accessToken}`,
          ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
      return {
        status: result.status,
        body: (await result.json()) as {
          success: boolean;
          data?: unknown;
          error?: { code: string };
        },
      };
    };
  };

  /** Sends a multipart form, which the JSON caller cannot. */
  const uploadAs = async (email: string, path: string, form: FormData) => {
    const result = await app.request(path, {
      method: 'POST',
      headers: { Authorization: `Bearer ${await accessTokenFor(email)}` },
      body: form,
    });
    return {
      status: result.status,
      body: (await result.json()) as {
        success: boolean;
        data?: unknown;
        error?: { code: string };
      },
    };
  };

  /** Registers a vehicle the way the web does: its fields as JSON and its photos, in one form. */
  const registerVehicleAs = (
    email: string,
    vehicle: Record<string, unknown>,
    photos: File[] = [photoFile()]
  ) => {
    const form = new FormData();
    form.append('vehicle', JSON.stringify(vehicle));
    photos.forEach((photo) => {
      form.append('photos', photo);
    });
    return uploadAs(email, '/api/vehicles', form);
  };

  return {
    app,
    signInAs,
    uploadAs,
    registerVehicleAs,
    accessTokenFor,
    signAccessToken: iam.signAccessToken,
    authRepository,
    ...repositories,
  };
}

/** A stand-in photo: the API checks type and size, never the pixels. */
export function photoFile(type = 'image/jpeg', bytes = 1024): File {
  return new File([new Uint8Array(bytes)], 'photo', { type });
}

export type ApiCaller = Awaited<ReturnType<Awaited<ReturnType<typeof createTestApp>>['signInAs']>>;
