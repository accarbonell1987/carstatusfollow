import {
  NO_CUSTOMER_ACTIVITY,
  type Customer,
  type CustomerActivity,
  type CustomerInput,
  type CustomerQuery,
} from '../../domain/customer.js';
import type { Page, PageQuery } from '../../domain/pagination.js';
import { IN_SHOP_ORDER_STATUSES } from '../../domain/vehicle.js';
import type { Prisma, PrismaClient } from '../../generated/prisma/client.js';

import type { CustomerRepository } from './customer.repository.js';

const withVehicleCount = { _count: { select: { vehicles: true } } } as const;

type CustomerRow = Prisma.CustomerGetPayload<{ include: typeof withVehicleCount }>;

export class CustomerPrismaRepository implements CustomerRepository {
  constructor(private readonly database: PrismaClient) {}

  async list(
    shopId: string,
    {
      page,
      pageSize,
      search,
      kind,
      inShop,
      noEmailNotices,
      noPortal,
      unreachable,
    }: PageQuery & CustomerQuery
  ): Promise<Page<Customer>> {
    const where: Prisma.CustomerWhereInput = { shopId };
    // Each filter is its own condition, so none of them overwrites the search's OR.
    const conditions: Prisma.CustomerWhereInput[] = [];
    if (kind) {
      where.kind = kind;
    }
    if (inShop) {
      conditions.push({
        serviceOrders: { some: { status: { in: [...IN_SHOP_ORDER_STATUSES] } } },
      });
    }
    if (noEmailNotices) {
      conditions.push({ OR: [{ email: null }, { notifyOptIn: false }] });
    }
    if (noPortal) {
      conditions.push({ portalSessions: { none: {} } });
    }
    if (unreachable) {
      conditions.push({ phone: null, email: null });
    }
    if (conditions.length > 0) {
      where.AND = conditions;
    }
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
    const activity = await this.activityOf(
      shopId,
      rows.map((row) => row.id)
    );
    return {
      data: rows.map((row) => toCustomer(row, activity.get(row.id))),
      total,
      page,
      pageSize,
    };
  }

  async findById(shopId: string, id: string): Promise<Customer | null> {
    const row = await this.database.customer.findFirst({
      where: { id, shopId },
      include: withVehicleCount,
    });
    if (!row) {
      return null;
    }
    const activity = await this.activityOf(shopId, [row.id]);
    return toCustomer(row, activity.get(row.id));
  }

  async create(shopId: string, input: CustomerInput): Promise<Customer> {
    const row = await this.database.customer.create({
      data: { ...input, shopId },
      include: withVehicleCount,
    });
    return toCustomer(row, NO_CUSTOMER_ACTIVITY);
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

  /** Last visit, orders at the shop and portal use for a page: three grouped queries. */
  private async activityOf(
    shopId: string,
    customerIds: string[]
  ): Promise<Map<string, CustomerActivity>> {
    if (customerIds.length === 0) {
      return new Map();
    }
    const scope = { shopId, customerId: { in: customerIds } };
    const [lastVisits, inShop, portalUsers] = await Promise.all([
      this.database.serviceOrder.groupBy({
        by: ['customerId'],
        where: { ...scope, status: { not: 'cancelled' } },
        _max: { openedAt: true },
      }),
      this.database.serviceOrder.groupBy({
        by: ['customerId'],
        where: { ...scope, status: { in: [...IN_SHOP_ORDER_STATUSES] } },
        _count: { _all: true },
      }),
      this.database.portalSession.groupBy({ by: ['customerId'], where: scope }),
    ]);
    return new Map(
      customerIds.map((customerId): [string, CustomerActivity] => [
        customerId,
        {
          lastVisitAt:
            lastVisits.find((visit) => visit.customerId === customerId)?._max.openedAt ?? null,
          ordersInShop: inShop.find((orders) => orders.customerId === customerId)?._count._all ?? 0,
          hasUsedPortal: portalUsers.some((session) => session.customerId === customerId),
        },
      ])
    );
  }
}

function toCustomer(
  { _count, shopId: _shopId, ...row }: CustomerRow,
  activity: CustomerActivity | undefined
): Customer {
  return { ...row, vehicleCount: _count.vehicles, activity: activity ?? NO_CUSTOMER_ACTIVITY };
}
