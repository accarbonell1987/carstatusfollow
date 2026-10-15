import { createApp } from '../app.js';
import type { MembershipRole } from '../domain/auth.js';
import { hashPassword } from '../lib/password.js';
import { AuthInMemoryRepository } from '../repositories/auth/index.js';
import { StaffInMemoryRepository } from '../repositories/staff/index.js';
import { AccountService } from '../services/account.service.js';
import { AuthService } from '../services/auth.service.js';
import { StaffService } from '../services/staff.service.js';

import { createInMemoryServices } from './create-in-memory-services.js';

const PASSWORD = 'secret-password';

/**
 * The real app over in-memory repositories, with one user per role in `shop-1` and an owner
 * in `shop-2`, so tests can drive HTTP end to end and check shop isolation.
 */
export async function createTestApp({ now }: { now?: () => Date } = {}) {
  const authRepository = new AuthInMemoryRepository();
  const passwordHash = await hashPassword(PASSWORD);
  const staff: { email: string; shopId: string; role: MembershipRole }[] = [
    { email: 'owner@shop-1.test', shopId: 'shop-1', role: 'owner' },
    { email: 'desk@shop-1.test', shopId: 'shop-1', role: 'front_desk' },
    { email: 'mechanic@shop-1.test', shopId: 'shop-1', role: 'mechanic' },
    { email: 'owner@shop-2.test', shopId: 'shop-2', role: 'owner' },
  ];
  staff.forEach(({ email, shopId, role }, index) => {
    authRepository.users.push({
      id: `user-${String(index + 1)}`,
      email,
      name: email,
      passwordHash,
      memberships: [{ shopId, role }],
    });
  });

  const authService = new AuthService(authRepository, {
    accessTokenTtlSeconds: 900,
    refreshTokenTtlDays: 30,
  });
  const { repositories, ...services } = createInMemoryServices(now ? { now } : {});
  // Team management works on the same users and sessions sign-in reads.
  const staffRepository = new StaffInMemoryRepository(authRepository);
  const app = createApp({
    authService,
    ...services,
    staffService: new StaffService(staffRepository, { now }),
    accountService: new AccountService(staffRepository, { now }),
    corsOrigin: '*',
    isLoggingEnabled: false,
  });

  const accessTokenFor = async (email: string) => {
    const response = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: PASSWORD }),
    });
    const { data } = (await response.json()) as { data: { accessToken: string } };
    return data.accessToken;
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
    authRepository,
    ...repositories,
  };
}

/** A stand-in photo: the API checks type and size, never the pixels. */
export function photoFile(type = 'image/jpeg', bytes = 1024): File {
  return new File([new Uint8Array(bytes)], 'photo', { type });
}

export type ApiCaller = Awaited<ReturnType<Awaited<ReturnType<typeof createTestApp>>['signInAs']>>;
