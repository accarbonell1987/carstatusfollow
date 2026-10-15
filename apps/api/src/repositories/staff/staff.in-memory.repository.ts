import type { MembershipRole, UserCredentials } from '../../domain/auth.js';
import type {
  Account,
  AccountChanges,
  SessionRevocation,
  StaffMember,
} from '../../domain/staff.js';
import { toChanges } from '../../lib/shared-schemas.js';
import type { AuthInMemoryRepository } from '../auth/index.js';

import type { StaffRepository } from './staff.repository.js';

/**
 * In-memory implementation for tests. It works on the auth repository's users and sessions,
 * so a member added here can sign in and a revoked session stops authenticating, exactly as
 * with the shared tables in Postgres.
 */
export class StaffInMemoryRepository implements StaffRepository {
  private nextId = 1;

  constructor(private readonly auth: AuthInMemoryRepository) {}

  listMembers(shopId: string): Promise<StaffMember[]> {
    const members = this.auth.users
      .filter((user) => user.memberships.some((membership) => membership.shopId === shopId))
      .map((user) => toMember(user, shopId))
      .sort((first, second) => first.name.localeCompare(second.name));
    return Promise.resolve(members);
  }

  findMember(shopId: string, userId: string): Promise<StaffMember | null> {
    const user = this.findUser(userId);
    const isMember = user?.memberships.some((membership) => membership.shopId === shopId);
    return Promise.resolve(user && isMember ? toMember(user, shopId) : null);
  }

  countOwners(shopId: string): Promise<number> {
    const owners = this.auth.users.filter((user) =>
      user.memberships.some(
        (membership) => membership.shopId === shopId && membership.role === 'owner'
      )
    );
    return Promise.resolve(owners.length);
  }

  findAccountByEmail(email: string): Promise<Account | null> {
    const user = this.auth.users.find((candidate) => candidate.email === email.toLowerCase());
    return Promise.resolve(user ? toAccount(user) : null);
  }

  findAccountById(userId: string): Promise<Account | null> {
    const user = this.findUser(userId);
    return Promise.resolve(user ? toAccount(user) : null);
  }

  createMember(
    shopId: string,
    { role, ...user }: { name: string; email: string; passwordHash: string; role: MembershipRole }
  ): Promise<string> {
    const id = `staff-user-${String(this.nextId++)}`;
    this.auth.users.push({ ...user, id, memberships: [{ shopId, role }] });
    return Promise.resolve(id);
  }

  addMembership(shopId: string, userId: string, role: MembershipRole): Promise<void> {
    this.findUser(userId)?.memberships.push({ shopId, role });
    return Promise.resolve();
  }

  updateRole(shopId: string, userId: string, role: MembershipRole): Promise<boolean> {
    const membership = this.findUser(userId)?.memberships.find(
      (candidate) => candidate.shopId === shopId
    );
    if (membership) {
      membership.role = role;
    }
    return Promise.resolve(membership !== undefined);
  }

  removeMembership(shopId: string, userId: string): Promise<boolean> {
    const user = this.findUser(userId);
    const before = user?.memberships.length ?? 0;
    if (user) {
      user.memberships = user.memberships.filter((membership) => membership.shopId !== shopId);
    }
    return Promise.resolve((user?.memberships.length ?? 0) < before);
  }

  updateAccount(userId: string, changes: AccountChanges): Promise<void> {
    const user = this.findUser(userId);
    if (user) {
      Object.assign(user, toChanges(changes));
    }
    return Promise.resolve();
  }

  revokeSessions(
    userId: string,
    revokedAt: Date,
    { shopId, exceptSessionId }: SessionRevocation = {}
  ): Promise<void> {
    this.auth.sessions
      .filter(
        (session) =>
          session.userId === userId &&
          session.revokedAt === null &&
          (!shopId || session.shopId === shopId) &&
          session.id !== exceptSessionId
      )
      .forEach((session) => {
        session.revokedAt = revokedAt;
      });
    return Promise.resolve();
  }

  private findUser(userId: string): UserCredentials | undefined {
    return this.auth.users.find((user) => user.id === userId);
  }
}

function toMember(user: UserCredentials, shopId: string): StaffMember {
  const membership = user.memberships.find((candidate) => candidate.shopId === shopId);
  if (!membership) {
    throw new Error(`Test data: ${user.id} is not a member of ${shopId}`);
  }
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: membership.role,
    hasOtherShops: user.memberships.some((candidate) => candidate.shopId !== shopId),
  };
}

function toAccount({ id, name, email, passwordHash, memberships }: UserCredentials): Account {
  return {
    id,
    name,
    email,
    passwordHash,
    shopIds: memberships.map((membership) => membership.shopId),
  };
}
