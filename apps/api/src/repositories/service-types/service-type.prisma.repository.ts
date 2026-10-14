import type { ServiceType, ServiceTypeInput } from '../../domain/catalog.js';
import type { Page, PageQuery } from '../../domain/pagination.js';
import type { Prisma, PrismaClient } from '../../generated/prisma/client.js';

import type { ServiceTypeRepository } from './service-type.repository.js';

type ServiceTypeRow = Prisma.ServiceTypeGetPayload<object>;

export class ServiceTypePrismaRepository implements ServiceTypeRepository {
  constructor(private readonly database: PrismaClient) {}

  async list(shopId: string, { page, pageSize, search }: PageQuery): Promise<Page<ServiceType>> {
    const where: Prisma.ServiceTypeWhereInput = { shopId };
    if (search) {
      const contains = { contains: search, mode: 'insensitive' as const };
      where.OR = [{ name: contains }, { description: contains }];
    }
    const [rows, total] = await this.database.$transaction([
      this.database.serviceType.findMany({
        where,
        orderBy: { name: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.database.serviceType.count({ where }),
    ]);
    return { data: rows.map(toServiceType), total, page, pageSize };
  }

  async findById(shopId: string, id: string): Promise<ServiceType | null> {
    const row = await this.database.serviceType.findFirst({ where: { id, shopId } });
    return row ? toServiceType(row) : null;
  }

  async isNameTaken(shopId: string, name: string, exceptId?: string): Promise<boolean> {
    const count = await this.database.serviceType.count({
      where: {
        shopId,
        name: { equals: name, mode: 'insensitive' },
        ...(exceptId ? { id: { not: exceptId } } : {}),
      },
    });
    return count > 0;
  }

  async create(shopId: string, input: ServiceTypeInput): Promise<ServiceType> {
    return toServiceType(await this.database.serviceType.create({ data: { ...input, shopId } }));
  }

  async update(shopId: string, id: string, input: ServiceTypeInput): Promise<ServiceType | null> {
    // updateMany scopes by shop; a plain update by id alone could touch another shop's row.
    const { count } = await this.database.serviceType.updateMany({
      where: { id, shopId },
      data: input,
    });
    return count === 0 ? null : this.findById(shopId, id);
  }

  async delete(shopId: string, id: string): Promise<boolean> {
    const { count } = await this.database.serviceType.deleteMany({ where: { id, shopId } });
    return count > 0;
  }
}

function toServiceType({
  shopId: _shopId,
  defaultLaborPrice,
  ...row
}: ServiceTypeRow): ServiceType {
  return { ...row, defaultLaborPrice: defaultLaborPrice.toNumber() };
}
