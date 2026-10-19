import type { MemberRecord, MembershipRole, NewMember, Profile } from '../../domain/auth.js';
import type { ShopLogoLinker } from '../../domain/shop.js';
import type { PrismaClient } from '../../generated/prisma/client.js';

import type { AuthRepository } from './auth.repository.js';

export class AuthPrismaRepository implements AuthRepository {
  constructor(
    private readonly database: PrismaClient,
    private readonly logoUrl: ShopLogoLinker
  ) {}

  async findMember(iamUserId: string, tenantId: string): Promise<MemberRecord | null> {
    const membership = await this.database.membership.findFirst({
      where: { user: { iamUserId }, shop: { tenantId } },
      select: { userId: true, shopId: true, role: true },
    });
    return membership;
  }

  /**
   * One transaction, so two first requests racing for the same tenant cannot leave half a
   * shop. A shop or a user from before the IAM is linked rather than duplicated: the shop by
   * the tenant slug it was seeded with, the user by email.
   */
  provisionMember(member: NewMember): Promise<MemberRecord & { isNewShop: boolean }> {
    return this.database.$transaction(async (transaction) => {
      const linked = await transaction.shop.findUnique({ where: { tenantId: member.tenantId } });
      const { shop, isNewShop } = linked
        ? { shop: linked, isNewShop: false }
        : await this.linkOrCreateShop(transaction, member);

      const email = member.email.toLowerCase();
      const existingUser =
        (await transaction.user.findUnique({ where: { iamUserId: member.iamUserId } })) ??
        (await transaction.user.findUnique({ where: { email } }));
      const user = existingUser
        ? await transaction.user.update({
            where: { id: existingUser.id },
            data: { iamUserId: member.iamUserId },
          })
        : await transaction.user.create({
            data: { iamUserId: member.iamUserId, email, name: member.name },
          });

      await transaction.membership.upsert({
        where: { userId_shopId: { userId: user.id, shopId: shop.id } },
        update: { role: member.role },
        create: { userId: user.id, shopId: shop.id, role: member.role },
      });
      return { userId: user.id, shopId: shop.id, role: member.role, isNewShop };
    });
  }

  async setRole(userId: string, shopId: string, role: MembershipRole): Promise<void> {
    await this.database.membership.update({
      where: { userId_shopId: { userId, shopId } },
      data: { role },
    });
  }

  async getProfile(userId: string, shopId: string): Promise<Profile | null> {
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

  private async linkOrCreateShop(
    transaction: Parameters<Parameters<PrismaClient['$transaction']>[0]>[0],
    member: NewMember
  ) {
    const bySlug = await transaction.shop.findUnique({ where: { slug: member.tenantSlug } });
    if (bySlug?.tenantId === null) {
      const shop = await transaction.shop.update({
        where: { id: bySlug.id },
        data: { tenantId: member.tenantId },
      });
      return { shop, isNewShop: false };
    }
    // A slug already taken by another tenant's shop gets the tenant id appended: slugs are
    // unique here but the IAM only guarantees uniqueness among its own tenants.
    const slug = bySlug ? `${member.tenantSlug}-${member.tenantId.slice(0, 8)}` : member.tenantSlug;
    const shop = await transaction.shop.create({
      data: { tenantId: member.tenantId, name: member.shopName, slug },
    });
    return { shop, isNewShop: true };
  }
}
