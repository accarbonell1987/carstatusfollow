import { createApp } from '../app.js';
import type { MembershipRole } from '../domain/auth.js';
import { hashPassword } from '../lib/password.js';
import { AuthInMemoryRepository } from '../repositories/auth/index.js';
import { CustomerInMemoryRepository } from '../repositories/customers/index.js';
import { PartInMemoryRepository } from '../repositories/parts/index.js';
import { ServiceTypeInMemoryRepository } from '../repositories/service-types/index.js';
import { VehicleInMemoryRepository } from '../repositories/vehicles/index.js';
import { AuthService } from '../services/auth.service.js';
import { CustomerService } from '../services/customer.service.js';
import { PartService } from '../services/part.service.js';
import { ServiceTypeService } from '../services/service-type.service.js';
import { VehicleService } from '../services/vehicle.service.js';

const PASSWORD = 'secret-password';

/**
 * The real app over in-memory repositories, with one user per role in `shop-1` and an owner
 * in `shop-2`, so tests can drive HTTP end to end and check shop isolation.
 */
export async function createTestApp() {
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

  const customerRepository = new CustomerInMemoryRepository();
  const vehicleRepository = new VehicleInMemoryRepository((shopId, customerId) => {
    const owner = customerRepository.customers.find(
      (customer) => customer.shopId === shopId && customer.id === customerId
    );
    return owner ? { id: owner.id, name: owner.name, phone: owner.phone } : undefined;
  });

  const authService = new AuthService(authRepository, {
    accessTokenTtlSeconds: 900,
    refreshTokenTtlDays: 30,
  });
  const app = createApp({
    authService,
    customerService: new CustomerService(customerRepository),
    vehicleService: new VehicleService(vehicleRepository, customerRepository),
    serviceTypeService: new ServiceTypeService(new ServiceTypeInMemoryRepository()),
    partService: new PartService(new PartInMemoryRepository()),
    corsOrigin: '*',
    isLoggingEnabled: false,
  });

  /** Signs in and returns a function that calls the API as that user. */
  const signInAs = async (email: string) => {
    const response = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: PASSWORD }),
    });
    const { data } = (await response.json()) as { data: { accessToken: string } };
    return async (method: string, path: string, body?: unknown) => {
      const result = await app.request(path, {
        method,
        headers: {
          Authorization: `Bearer ${data.accessToken}`,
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

  return { app, signInAs, customerRepository, vehicleRepository };
}

export type ApiCaller = Awaited<ReturnType<Awaited<ReturnType<typeof createTestApp>>['signInAs']>>;
