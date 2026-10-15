import type { MembershipRole } from '../../domain/auth.js';
import type {
  Account,
  AccountChanges,
  SessionRevocation,
  StaffMember,
} from '../../domain/staff.js';
import type { Prisma, PrismaClient } from '../../generated/prisma/client.js';
import { toChanges } from '../../lib/shared-schemas.js';

import type { StaffRepository } from './staff.repository.js';

const memberInclude = {
  user: { include: { memberships: { select: { shopId: true } } } },
} satisfies Prisma.MembershipInclude;

type MemberRow = Prisma.MembershipGetPayload<{ include: typeof memberInclude }>;

const accountInclude = {
  memberships: { select: { shopId: true }, orderBy: { createdAt: 'asc' } },
} satisfies Prisma.UserInclude;

type AccountRow = Prisma.UserGetPayload<{ include: typeof accountInclude }>;

export class StaffPrismaRepository implements StaffRepository {
  constructor(private readonly database: PrismaClient) {}

  async listMembers(shopId: string): Promise<StaffMember[]> {
    const rows = await this.database.membership.findMany({
      where: { shopId },
      include: memberInclude,
      orderBy: { user: { name: 'asc' } },
    });
    return rows.map(toMember);
  }

  async findMember(shopId: string, userId: string): Promise<StaffMember | null> {
    const row = await this.database.membership.findUnique({
      where: { userId_shopId: { userId, shopId } },
      include: memberInclude,
    });
    return row ? toMember(row) : null;
  }

  countOwners(shopId: string): Promise<number> {
    return this.database.membership.count({ where: { shopId, role: 'owner' } });
  }

  async findAccountByEmail(email: string): Promise<Account | null> {
    const row = await this.database.user.findUnique({
      where: { email: email.toLowerCase() },
      include: accountInclude,
    });
    return row ? toAccount(row) : null;
  }

  async findAccountById(userId: string): Promise<Account | null> {
    const row = await this.database.user.findUnique({
      where: { id: userId },
      include: accountInclude,
    });
    return row ? toAccount(row) : null;
  }

  async createMember(
    shopId: string,
    { role, ...user }: { name: string; email: string; passwordHash: string; role: MembershipRole }
  ): Promise<string> {
    const created = await this.database.user.create({
      data: { ...user, memberships: { create: { shopId, role } } },
      select: { id: true },
    });
    return created.id;
  }

  async addMembership(shopId: string, userId: string, role: MembershipRole): Promise<void> {
    await this.database.membership.create({ data: { shopId, userId, role } });
  }

  async updateRole(shopId: string, userId: string, role: MembershipRole): Promise<boolean> {
    const { count } = await this.database.membership.updateMany({
      where: { shopId, userId },
      data: { role },
    });
    return count > 0;
  }

  async removeMembership(shopId: string, userId: string): Promise<boolean> {
    const { count } = await this.database.membership.deleteMany({ where: { shopId, userId } });
    return count > 0;
  }

  async updateAccount(userId: string, changes: AccountChanges): Promise<void> {
    await this.database.user.update({ where: { id: userId }, data: toChanges(changes) });
  }

  async revokeSessions(
    userId: string,
    revokedAt: Date,
    { shopId, exceptSessionId }: SessionRevocation = {}
  ): Promise<void> {
    await this.database.session.updateMany({
      where: {
        userId,
        revokedAt: null,
        ...(shopId ? { shopId } : {}),
        ...(exceptSessionId ? { id: { not: exceptSessionId } } : {}),
      },
      data: { revokedAt },
    });
  }
}

function toMember({ role, shopId, user }: MemberRow): StaffMember {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role,
    hasOtherShops: user.memberships.some((membership) => membership.shopId !== shopId),
  };
}

function toAccount({ id, name, email, passwordHash, memberships }: AccountRow): Account {
  return {
    id,
    name,
    email,
    passwordHash,
    shopIds: memberships.map((membership) => membership.shopId),
  };
}
