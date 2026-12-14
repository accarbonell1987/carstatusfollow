import type {
  MemberRecord,
  MembershipRole,
  NewMember,
  StaffContact,
  StoredMember,
  StoredProfile,
  StoredUser,
  UserIdentity,
} from '../../domain/auth.js';
import { normalizeEmail } from '../../domain/auth.js';
import type { ShopLogoLinker } from '../../domain/shop.js';
import type { PrismaClient } from '../../generated/prisma/client.js';

import type { AuthRepository } from './auth.repository.js';

type Transaction = Parameters<Parameters<PrismaClient['$transaction']>[0]>[0];

export class AuthPrismaRepository implements AuthRepository {
  constructor(
    private readonly database: PrismaClient,
    private readonly logoUrl: ShopLogoLinker
  ) {}

  async findMember(iamUserId: string, tenantId: string): Promise<StoredMember | null> {
    const membership = await this.database.membership.findFirst({
      where: { user: { iamUserId }, shop: { tenantId } },
      select: { userId: true, shopId: true, role: true, user: { select: { email: true } } },
    });
    if (!membership) {
      return null;
    }
    const { user, ...member } = membership;
    return { ...member, email: user.email };
  }

  findUser(userId: string): Promise<StoredUser | null> {
    return this.database.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true },
    });
  }

  findUserByIamUserId(iamUserId: string): Promise<StoredUser | null> {
    return this.database.user.findUnique({
      where: { iamUserId },
      select: { id: true, email: true, name: true },
    });
  }

  async updateUserIdentity(userId: string, changes: Partial<UserIdentity>): Promise<void> {
    await this.database.user.update({ where: { id: userId }, data: changes });
  }

  /**
   * One transaction, so a first request never leaves half a shop. The shop is found only by
   * tenant id: a shop is never linked to a tenant by its slug, because the IAM lets whoever
   * signs up first pick a slug, and that would hand them a shop with someone else's
   * customers. A shop seeded before its tenant is linked by the seed (SEED_TENANT_ID).
   */
  provisionMember(member: NewMember): Promise<MemberRecord & { isNewShop: boolean }> {
    return this.database.$transaction(async (transaction) => {
      const linked = await transaction.shop.findUnique({ where: { tenantId: member.tenantId } });
      const { shop, isNewShop } = linked
        ? { shop: linked, isNewShop: false }
        : { shop: await this.createShop(transaction, member), isNewShop: true };

      const user = await this.findOrCreateUser(transaction, member);
      await transaction.membership.upsert({
        where: { userId_shopId: { userId: user.id, shopId: shop.id } },
        update: { role: member.role },
        create: { userId: user.id, shopId: shop.id, role: member.role },
      });
      return { userId: user.id, shopId: shop.id, role: member.role, isNewShop };
    });
  }

  countMembers(tenantId: string): Promise<number> {
    return this.database.membership.count({ where: { shop: { tenantId } } });
  }

  async removeMembersExcept(shopId: string, iamUserIds: readonly string[]): Promise<void> {
    await this.database.membership.deleteMany({
      where: {
        shopId,
        user: { OR: [{ iamUserId: null }, { iamUserId: { notIn: [...iamUserIds] } }] },
      },
    });
  }

  async setRole(userId: string, shopId: string, role: MembershipRole): Promise<void> {
    await this.database.membership.update({
      where: { userId_shopId: { userId, shopId } },
      data: { role },
    });
  }

  async setShopName(shopId: string, name: string): Promise<void> {
    await this.database.shop.update({ where: { id: shopId }, data: { name } });
  }

  async getProfile(userId: string, shopId: string): Promise<StoredProfile | null> {
    const membership = await this.database.membership.findUnique({
      where: { userId_shopId: { userId, shopId } },
      include: { user: true, shop: true },
    });
    if (!membership) {
      return null;
    }
    const { user, shop, role } = membership;
    return {
      user: { id: user.id, email: user.email, name: user.name },
      shop: {
        id: shop.id,
        name: shop.name,
        slug: shop.slug,
        currency: shop.currency,
        logoUrl: this.logoUrl(shop.id, shop.logoKey),
      },
      role,
    };
  }

  async listOwners(shopId: string): Promise<StaffContact[]> {
    const memberships = await this.database.membership.findMany({
      where: { shopId, role: 'owner' },
      select: { user: { select: { id: true, email: true, name: true } } },
      orderBy: { createdAt: 'asc' },
    });
    return memberships.map(({ user }) => user);
  }

  private async createShop(transaction: Transaction, member: NewMember) {
    // Slugs are unique here but the IAM only guarantees that among its own tenants, so a
    // taken one gets the tenant id appended.
    const isSlugTaken =
      (await transaction.shop.findUnique({ where: { slug: member.tenantSlug } })) !== null;
    const slug = isSlugTaken
      ? `${member.tenantSlug}-${member.tenantId.slice(0, 8)}`
      : member.tenantSlug;
    return transaction.shop.create({
      data: { tenantId: member.tenantId, name: member.shopName, slug },
    });
  }

  /**
   * One local account per IAM user. IAM emails are unique per tenant, not globally, so an
   * email only links an account from before the IAM (no iamUserId yet); otherwise the same
   * address in another tenant is another person and gets its own account.
   */
  private async findOrCreateUser(transaction: Transaction, member: NewMember) {
    const email = normalizeEmail(member.email);
    const byIamUser = await transaction.user.findUnique({ where: { iamUserId: member.iamUserId } });
    if (byIamUser) {
      return byIamUser;
    }
    const legacy = await transaction.user.findFirst({ where: { email, iamUserId: null } });
    if (legacy) {
      return transaction.user.update({
        where: { id: legacy.id },
        data: { iamUserId: member.iamUserId },
      });
    }
    return transaction.user.create({
      data: { iamUserId: member.iamUserId, email, name: member.name },
    });
  }
}
