import type { Part, PartInput } from '../../domain/catalog.js';
import type { Page, PageQuery } from '../../domain/pagination.js';
import type { PartPriceChange, PartPriceChangeResult } from '../../domain/part-price-change.js';
import type { Prisma, PrismaClient } from '../../generated/prisma/client.js';

import type { PartRepository } from './part.repository.js';

// The id breaks ties, so the preview's examples keep their order.
const byName: Prisma.PartOrderByWithRelationInput[] = [{ name: 'asc' }, { id: 'asc' }];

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

  async listAll(shopId: string): Promise<Part[]> {
    const rows = await this.database.part.findMany({ where: { shopId }, orderBy: byName });
    return rows.map(toPart);
  }

  async changePrices(
    shopId: string,
    previewToken: string,
    plan: (parts: Part[]) => readonly Pick<PartPriceChange, 'id' | 'after'>[]
  ): Promise<PartPriceChangeResult> {
    return this.database.$transaction(async (transaction) => {
      // Locked until the write: a repeated request waits here, then finds the first one saved.
      await lockParts(transaction, shopId);
      const applied = await findApplied(transaction, shopId, previewToken);
      if (applied !== null) {
        return { changed: applied, isRepeat: true };
      }
      const rows = await transaction.part.findMany({ where: { shopId }, orderBy: byName });
      const changes = plan(rows.map(toPart));
      const ids = changes.map(({ id }) => id);
      const prices = changes.map(({ after }) => String(after));
      await transaction.$executeRaw`
        UPDATE parts
        SET unit_price = change.price::numeric, updated_at = ${new Date()}
        FROM unnest(${ids}::text[], ${prices}::text[]) AS change(id, price)
        WHERE parts.id = change.id AND parts.shop_id = ${shopId}`;
      await transaction.partPriceChange.create({
        data: { shopId, previewToken, changed: changes.length },
      });
      return { changed: changes.length, isRepeat: false };
    });
  }

  findPriceChange(shopId: string, previewToken: string): Promise<number | null> {
    return this.database.$transaction(async (transaction) => {
      await lockParts(transaction, shopId);
      return findApplied(transaction, shopId, previewToken);
    });
  }

  async delete(shopId: string, id: string): Promise<boolean> {
    const { count } = await this.database.part.deleteMany({ where: { id, shopId } });
    return count > 0;
  }
}

async function lockParts(transaction: Prisma.TransactionClient, shopId: string): Promise<void> {
  await transaction.$queryRaw`
    SELECT id FROM parts WHERE shop_id = ${shopId} ORDER BY id FOR UPDATE`;
}

async function findApplied(
  transaction: Prisma.TransactionClient,
  shopId: string,
  previewToken: string
): Promise<number | null> {
  const row = await transaction.partPriceChange.findUnique({
    where: { shopId_previewToken: { shopId, previewToken } },
  });
  return row?.changed ?? null;
}

function toPart({ shopId: _shopId, unitPrice, ...row }: PartRow): Part {
  return { ...row, unitPrice: unitPrice.toNumber() };
}
