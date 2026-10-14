import type { Part, PartInput } from '../../domain/catalog.js';
import type { Page, PageQuery } from '../../domain/pagination.js';
import type { Prisma, PrismaClient } from '../../generated/prisma/client.js';

import type { PartRepository } from './part.repository.js';

type PartRow = Prisma.PartGetPayload<object>;

export class PartPrismaRepository implements PartRepository {
  constructor(private readonly database: PrismaClient) {}

  async list(shopId: string, { page, pageSize, search }: PageQuery): Promise<Page<Part>> {
    const where: Prisma.PartWhereInput = { shopId };
    if (search) {
      const contains = { contains: search, mode: 'insensitive' as const };
      where.OR = [{ name: contains }, { sku: contains }, { brand: contains }];
    }
    const [rows, total] = await this.database.$transaction([
      this.database.part.findMany({
        where,
        orderBy: { name: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.database.part.count({ where }),
    ]);
    return { data: rows.map(toPart), total, page, pageSize };
  }

  async findById(shopId: string, id: string): Promise<Part | null> {
    const row = await this.database.part.findFirst({ where: { id, shopId } });
    return row ? toPart(row) : null;
  }

  async isSkuTaken(shopId: string, sku: string, exceptId?: string): Promise<boolean> {
    const count = await this.database.part.count({
      where: {
        shopId,
        sku,
        ...(exceptId ? { id: { not: exceptId } } : {}),
      },
    });
    return count > 0;
  }

  async create(shopId: string, input: PartInput): Promise<Part> {
    return toPart(await this.database.part.create({ data: { ...input, shopId } }));
  }

  async update(shopId: string, id: string, input: PartInput): Promise<Part | null> {
    // updateMany scopes by shop; a plain update by id alone could touch another shop's row.
    const { count } = await this.database.part.updateMany({
      where: { id, shopId },
      data: input,
    });
    return count === 0 ? null : this.findById(shopId, id);
  }

  async delete(shopId: string, id: string): Promise<boolean> {
    const { count } = await this.database.part.deleteMany({ where: { id, shopId } });
    return count > 0;
  }
}

function toPart({ shopId: _shopId, unitPrice, ...row }: PartRow): Part {
  return { ...row, unitPrice: unitPrice.toNumber() };
}
