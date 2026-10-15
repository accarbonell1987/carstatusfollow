import { beforeEach, describe, expect, it } from 'vitest';

import type { AuthContext } from '../domain/auth.js';
import { LastOwnerError } from '../errors.js';
import { AuthInMemoryRepository } from '../repositories/auth/index.js';
import { StaffInMemoryRepository } from '../repositories/staff/index.js';

import { StaffService } from './staff.service.js';

// The routes only let owners in, and an owner cannot act on themselves, so over HTTP another
// owner always remains. The service still guards the rule for any caller.
describe('StaffService', () => {
  let authRepository: AuthInMemoryRepository;
  let service: StaffService;
  const caller: AuthContext = {
    sessionId: 'session-1',
    userId: 'user-2',
    shopId: 'shop-1',
    role: 'front_desk',
  };

  beforeEach(() => {
    authRepository = new AuthInMemoryRepository();
    authRepository.users.push(
      {
        id: 'user-1',
        email: 'owner@example.com',
        name: 'Owner',
        passwordHash: 'hash',
        memberships: [{ shopId: 'shop-1', role: 'owner' }],
      },
      {
        id: 'user-2',
        email: 'desk@example.com',
        name: 'Desk',
        passwordHash: 'hash',
        memberships: [{ shopId: 'shop-1', role: 'front_desk' }],
      }
    );
    service = new StaffService(new StaffInMemoryRepository(authRepository));
  });

  it('never leaves a shop without an owner', async () => {
    await expect(service.changeRole(caller, 'user-1', 'mechanic')).rejects.toBeInstanceOf(
      LastOwnerError
    );
    await expect(service.remove(caller, 'user-1')).rejects.toBeInstanceOf(LastOwnerError);
  });

  it('takes over an account no shop uses, with the name and password given', async () => {
    authRepository.users.push({
      id: 'user-3',
      email: 'former@example.com',
      name: 'Former name',
      passwordHash: 'old-hash',
      memberships: [],
    });

    const member = await service.add('shop-1', {
      name: 'New name',
      email: 'Former@Example.com',
      role: 'mechanic',
      password: 'new-password',
    });

    expect(member).toMatchObject({ id: 'user-3', name: 'New name', hasOtherShops: false });
    expect(authRepository.users.find((user) => user.id === 'user-3')?.passwordHash).not.toBe(
      'old-hash'
    );
  });
});
