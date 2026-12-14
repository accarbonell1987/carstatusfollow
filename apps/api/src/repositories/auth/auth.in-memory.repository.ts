import type {
  MemberRecord,
  MembershipRole,
  NewMember,
  StaffContact,
  StoredMember,
  StoredProfile,
  StoredUser as StoredUserRecord,
  UserIdentity,
} from '../../domain/auth.js';
import { normalizeEmail } from '../../domain/auth.js';

import type { AuthRepository } from './auth.repository.js';

interface StoredUser {
  id: string;
  iamUserId: string;
  email: string;
  name: string;
}

interface StoredShop {
  id: string;
  tenantId: string;
  name: string;
  slug: string;
}

/**
 * In-memory implementation for tests. State is public so a test can arrange shops, users
 * and memberships directly; `profiles` answers getProfile as arranged.
 */
export class AuthInMemoryRepository implements AuthRepository {
  users: StoredUser[] = [];
  shops: StoredShop[] = [];
  memberships: MemberRecord[] = [];
  profiles: StoredProfile[] = [];

  findMember(iamUserId: string, tenantId: string): Promise<StoredMember | null> {
    const user = this.users.find((candidate) => candidate.iamUserId === iamUserId);
    const shop = this.shops.find((candidate) => candidate.tenantId === tenantId);
    const membership = this.memberships.find(
      (candidate) => candidate.userId === user?.id && candidate.shopId === shop?.id
    );
    return Promise.resolve(membership && user ? { ...membership, email: user.email } : null);
  }

  findUser(userId: string): Promise<StoredUserRecord | null> {
    return Promise.resolve(this.toStoredUser(this.users.find((user) => user.id === userId)));
  }

  findUserByIamUserId(iamUserId: string): Promise<StoredUserRecord | null> {
    return Promise.resolve(
      this.toStoredUser(this.users.find((user) => user.iamUserId === iamUserId))
    );
  }

  updateUserIdentity(userId: string, changes: Partial<UserIdentity>): Promise<void> {
    const user = this.users.find((candidate) => candidate.id === userId);
    if (user) {
      Object.assign(user, changes);
    }
    return Promise.resolve();
  }

  private toStoredUser(user: StoredUser | undefined): StoredUserRecord | null {
    return user ? { id: user.id, email: user.email, name: user.name } : null;
  }

  provisionMember(member: NewMember): Promise<MemberRecord & { isNewShop: boolean }> {
    let shop = this.shops.find((candidate) => candidate.tenantId === member.tenantId);
    const isNewShop = !shop;
    if (!shop) {
      shop = {
        id: `shop-${String(this.shops.length + 1)}`,
        tenantId: member.tenantId,
        name: member.shopName,
        slug: member.tenantSlug,
      };
      this.shops.push(shop);
    }
    let user = this.users.find((candidate) => candidate.iamUserId === member.iamUserId);
    if (!user) {
      user = {
        id: `user-${String(this.users.length + 1)}`,
        iamUserId: member.iamUserId,
        email: normalizeEmail(member.email),
        name: member.name,
      };
      this.users.push(user);
    }
    const record = { userId: user.id, shopId: shop.id, role: member.role };
    this.memberships = [
      ...this.memberships.filter(
        (candidate) => !(candidate.userId === user.id && candidate.shopId === shop.id)
      ),
      record,
    ];
    return Promise.resolve({ ...record, isNewShop });
  }

  countMembers(tenantId: string): Promise<number> {
    const shop = this.shops.find((candidate) => candidate.tenantId === tenantId);
    return Promise.resolve(
      this.memberships.filter((membership) => membership.shopId === shop?.id).length
    );
  }

  removeMembersExcept(shopId: string, iamUserIds: readonly string[]): Promise<void> {
    this.memberships = this.memberships.filter((membership) => {
      const user = this.users.find((candidate) => candidate.id === membership.userId);
      return membership.shopId !== shopId || iamUserIds.includes(user?.iamUserId ?? '');
    });
    return Promise.resolve();
  }

  setRole(userId: string, shopId: string, role: MembershipRole): Promise<void> {
    const membership = this.memberships.find(
      (candidate) => candidate.userId === userId && candidate.shopId === shopId
    );
    if (membership) {
      membership.role = role;
    }
    return Promise.resolve();
  }

  setShopName(shopId: string, name: string): Promise<void> {
    const shop = this.shops.find((candidate) => candidate.id === shopId);
    if (shop) {
      shop.name = name;
    }
    return Promise.resolve();
  }

  getProfile(userId: string, shopId: string): Promise<StoredProfile | null> {
    return Promise.resolve(
      this.profiles.find((profile) => profile.user.id === userId && profile.shop.id === shopId) ??
        null
    );
  }

  listOwners(shopId: string): Promise<StaffContact[]> {
    return Promise.resolve(
      this.memberships
        .filter((membership) => membership.shopId === shopId && membership.role === 'owner')
        .flatMap((membership) => {
          const user = this.users.find((candidate) => candidate.id === membership.userId);
          return user ? [{ id: user.id, email: user.email, name: user.name }] : [];
        })
    );
  }
}
