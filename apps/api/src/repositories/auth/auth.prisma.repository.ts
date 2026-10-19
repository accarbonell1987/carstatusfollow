import type { NewSession, Profile, SessionRecord, UserCredentials } from '../../domain/auth.js';
import type { ShopLogoLinker } from '../../domain/shop.js';
import type { PrismaClient } from '../../generated/prisma/client.js';

import type { AuthRepository } from './auth.repository.js';

export class AuthPrismaRepository implements AuthRepository {
  constructor(
    private readonly database: PrismaClient,
    private readonly logoUrl: ShopLogoLinker
  ) {}

  async findUserByEmail(email: string): Promise<UserCredentials | null> {
    const user = await this.database.user.findUnique({
      where: { email: email.toLowerCase() },
      include: { memberships: { orderBy: { createdAt: 'asc' } } },
    });
    if (!user) {
      return null;
    }
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      passwordHash: user.passwordHash,
      memberships: user.memberships.map((membership) => ({
        shopId: membership.shopId,
        role: membership.role,
      })),
    };
  }

  async createSession(session: NewSession): Promise<{ id: string }> {
    const created = await this.database.session.create({ data: session, select: { id: true } });
    return created;
  }

  findSessionByAccessTokenHash(hash: string): Promise<SessionRecord | null> {
    return this.findSession({ accessTokenHash: hash });
  }

  findSessionByRefreshTokenHash(hash: string): Promise<SessionRecord | null> {
    return this.findSession({ refreshTokenHash: hash });
  }

  async rotateSession(id: string, tokens: Omit<NewSession, 'userId' | 'shopId'>): Promise<void> {
    await this.database.session.update({ where: { id }, data: tokens });
  }

  async revokeSession(id: string, revokedAt: Date): Promise<void> {
    await this.database.session.update({ where: { id }, data: { revokedAt } });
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

  private async findSession(
    where: { accessTokenHash: string } | { refreshTokenHash: string }
  ): Promise<SessionRecord | null> {
    const session = await this.database.session.findUnique({ where });
    if (!session) {
      return null;
    }
    const membership = await this.database.membership.findUnique({
      where: { userId_shopId: { userId: session.userId, shopId: session.shopId } },
      select: { role: true },
    });
    return {
      id: session.id,
      userId: session.userId,
      shopId: session.shopId,
      role: membership?.role ?? null,
      accessExpiresAt: session.accessExpiresAt,
      refreshExpiresAt: session.refreshExpiresAt,
      revokedAt: session.revokedAt,
    };
  }
}
