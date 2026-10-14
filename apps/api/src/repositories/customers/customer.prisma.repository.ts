import type { Customer, CustomerInput } from '../../domain/customer.js';
import type { Page, PageQuery } from '../../domain/pagination.js';
import type { Prisma, PrismaClient } from '../../generated/prisma/client.js';

import type { CustomerRepository } from './customer.repository.js';

const withVehicleCount = { _count: { select: { vehicles: true } } } as const;

type CustomerRow = Prisma.CustomerGetPayload<{ include: typeof withVehicleCount }>;

export class CustomerPrismaRepository implements CustomerRepository {
  constructor(private readonly database: PrismaClient) {}

  async list(shopId: string, { page, pageSize, search }: PageQuery): Promise<Page<Customer>> {
    const where: Prisma.CustomerWhereInput = { shopId };
    if (search) {
      const contains = { contains: search, mode: 'insensitive' as const };
      where.OR = [
        { name: contains },
        { phone: contains },
        { email: contains },
        { documentId: contains },
      ];
    }
    const [rows, total] = await this.database.$transaction([
      this.database.customer.findMany({
        where,
        include: withVehicleCount,
        orderBy: { name: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.database.customer.count({ where }),
    ]);
    return { data: rows.map(toCustomer), total, page, pageSize };
  }

  async findById(shopId: string, id: string): Promise<Customer | null> {
    const row = await this.database.customer.findFirst({
      where: { id, shopId },
      include: withVehicleCount,
    });
    return row ? toCustomer(row) : null;
  }

  async create(shopId: string, input: CustomerInput): Promise<Customer> {
    const row = await this.database.customer.create({
      data: { ...input, shopId },
      include: withVehicleCount,
    });
    return toCustomer(row);
  }

  async update(shopId: string, id: string, input: CustomerInput): Promise<Customer | null> {
    // updateMany scopes by shop; a plain update by id alone could touch another shop's row.
    const { count } = await this.database.customer.updateMany({
      where: { id, shopId },
      data: input,
    });
    return count === 0 ? null : this.findById(shopId, id);
  }

  async delete(shopId: string, id: string): Promise<boolean> {
    const { count } = await this.database.customer.deleteMany({ where: { id, shopId } });
    return count > 0;
  }
}

function toCustomer({ _count, shopId: _shopId, ...row }: CustomerRow): Customer {
  return { ...row, vehicleCount: _count.vehicles };
}
