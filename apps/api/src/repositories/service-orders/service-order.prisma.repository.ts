import type { ConfirmedReception } from '../../domain/intake-learning.js';
import type { Page, PageQuery } from '../../domain/pagination.js';
import type {
  NewServiceOrder,
  ServiceOrder,
  ServiceOrderChanges,
  ServiceOrderItemInput,
  ServiceOrderQuery,
  ServiceOrderStatus,
  ServiceOrderStatusChange,
  ServiceOrderSummary,
} from '../../domain/service-order.js';
import { normalizePlate } from '../../domain/vehicle.js';
import type { Prisma, PrismaClient } from '../../generated/prisma/client.js';

import type { ServiceOrderRepository, StatusChangeRecord } from './service-order.repository.js';

const withParties = {
  vehicle: { select: { id: true, make: true, model: true, plate: true } },
  customer: { select: { id: true, name: true, phone: true } },
} as const;

const withDetail = { ...withParties, items: { orderBy: { createdAt: 'asc' } } } as const;

type SummaryRow = Prisma.ServiceOrderGetPayload<{ include: typeof withParties }>;
type DetailRow = Prisma.ServiceOrderGetPayload<{ include: typeof withDetail }>;

export class ServiceOrderPrismaRepository implements ServiceOrderRepository {
  constructor(private readonly database: PrismaClient) {}

  async list(
    shopId: string,
    { page, pageSize, search, status, vehicleId, customerId }: PageQuery & ServiceOrderQuery
  ): Promise<Page<ServiceOrderSummary>> {
    const where: Prisma.ServiceOrderWhereInput = { shopId };
    if (status) {
      where.status = status;
    }
    if (vehicleId) {
      where.vehicleId = vehicleId;
    }
    if (customerId) {
      where.customerId = customerId;
    }
    if (search) {
      const contains = { contains: search, mode: 'insensitive' as const };
      const number = Number(search.replace(/^#/, ''));
      where.OR = [
        ...(Number.isInteger(number) && number > 0 ? [{ number }] : []),
        { vehicle: { plate: { contains: normalizePlate(search) } } },
        { vehicle: { make: contains } },
        { vehicle: { model: contains } },
        { customer: { name: contains } },
        { complaint: contains },
      ];
    }
    const [rows, total] = await this.database.$transaction([
      this.database.serviceOrder.findMany({
        where,
        include: withParties,
        orderBy: { number: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.database.serviceOrder.count({ where }),
    ]);
    return { data: rows.map(toSummary), total, page, pageSize };
  }

  async findById(shopId: string, id: string): Promise<ServiceOrder | null> {
    const row = await this.database.serviceOrder.findFirst({
      where: { id, shopId },
      include: withDetail,
    });
    return row ? toServiceOrder(row) : null;
  }

  async listForVehicle(
    shopId: string,
    vehicleId: string,
    statuses: readonly ServiceOrderStatus[]
  ): Promise<ServiceOrder[]> {
    const rows = await this.database.serviceOrder.findMany({
      where: { shopId, vehicleId, status: { in: [...statuses] } },
      include: withDetail,
      orderBy: { openedAt: 'desc' },
    });
    return rows.map(toServiceOrder);
  }

  async create(shopId: string, input: NewServiceOrder): Promise<ServiceOrder> {
    const row = await this.database.$transaction(async (transaction) => {
      // The increment locks the shop row, so two orders opened at once get different numbers.
      const { orderCounter } = await transaction.shop.update({
        where: { id: shopId },
        data: { orderCounter: { increment: 1 } },
        select: { orderCounter: true },
      });
      const { openedById, ...fields } = input;
      return transaction.serviceOrder.create({
        data: {
          ...fields,
          shopId,
          number: orderCounter,
          statusChanges: {
            create: {
              shopId,
              fromStatus: null,
              toStatus: 'received',
              changedById: openedById ?? null,
            },
          },
        },
        include: withDetail,
      });
    });
    return toServiceOrder(row);
  }

  async update(
    shopId: string,
    id: string,
    changes: ServiceOrderChanges,
    statusChange?: StatusChangeRecord
  ): Promise<ServiceOrder | null> {
    // updateMany scopes by shop; a plain update by id alone could touch another shop's row.
    const count = await this.database.$transaction(async (transaction) => {
      const { count: updated } = await transaction.serviceOrder.updateMany({
        where: { id, shopId },
        data: changes,
      });
      if (updated > 0 && statusChange && changes.status) {
        await transaction.serviceOrderStatusChange.create({
          data: {
            shopId,
            serviceOrderId: id,
            fromStatus: statusChange.from,
            toStatus: changes.status,
            changedById: statusChange.changedById,
          },
        });
      }
      return updated;
    });
    return count === 0 ? null : this.findById(shopId, id);
  }

  async listStatusChanges(shopId: string, orderId: string): Promise<ServiceOrderStatusChange[]> {
    const rows = await this.database.serviceOrderStatusChange.findMany({
      where: { shopId, serviceOrderId: orderId },
      include: { changedBy: { select: { id: true, name: true } } },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
    return rows.map((row) => ({
      id: row.id,
      from: row.fromStatus,
      to: row.toStatus,
      changedBy: row.changedBy,
      at: row.createdAt,
    }));
  }

  countCreatedSince(shopId: string, since: Date): Promise<number> {
    return this.database.serviceOrder.count({ where: { shopId, createdAt: { gte: since } } });
  }

  async delete(shopId: string, id: string): Promise<boolean> {
    const { count } = await this.database.serviceOrder.deleteMany({ where: { id, shopId } });
    return count > 0;
  }

  async addItem(
    shopId: string,
    orderId: string,
    item: ServiceOrderItemInput & { lineTotal: number }
  ): Promise<boolean> {
    const order = await this.database.serviceOrder.findFirst({
      where: { id: orderId, shopId },
      select: { id: true },
    });
    if (!order) {
      return false;
    }
    await this.database.serviceOrderItem.create({
      data: { ...item, shopId, serviceOrderId: orderId },
    });
    return true;
  }

  async updateItem(
    shopId: string,
    orderId: string,
    itemId: string,
    item: ServiceOrderItemInput & { lineTotal: number }
  ): Promise<boolean> {
    const { count } = await this.database.serviceOrderItem.updateMany({
      where: { id: itemId, serviceOrderId: orderId, shopId },
      data: item,
    });
    return count > 0;
  }

  async deleteItem(shopId: string, orderId: string, itemId: string): Promise<boolean> {
    const { count } = await this.database.serviceOrderItem.deleteMany({
      where: { id: itemId, serviceOrderId: orderId, shopId },
    });
    return count > 0;
  }

  async findReception(
    shopId: string,
    id: string,
    itemsUntil: Date
  ): Promise<Omit<ConfirmedReception, 'intake'> | null> {
    const row = await this.database.serviceOrder.findFirst({
      where: { shopId, id },
      select: {
        vehicleId: true,
        odometerIn: true,
        complaint: true,
        items: { where: { createdAt: { lte: itemsUntil } }, orderBy: { createdAt: 'asc' } },
      },
    });
    if (!row) {
      return null;
    }
    return {
      vehicleId: row.vehicleId,
      odometer: row.odometerIn,
      complaint: row.complaint,
      items: row.items.map((item) => ({
        kind: item.kind,
        serviceTypeId: item.serviceTypeId,
        partId: item.partId,
        description: item.description,
        quantity: item.quantity.toNumber(),
      })),
    };
  }

  async hasOrdersFor(
    shopId: string,
    owner: { vehicleId: string } | { customerId: string }
  ): Promise<boolean> {
    return (await this.database.serviceOrder.count({ where: { shopId, ...owner } })) > 0;
  }
}

function toSummary(row: SummaryRow): ServiceOrderSummary {
  return {
    id: row.id,
    number: row.number,
    status: row.status,
    vehicle: row.vehicle,
    customer: row.customer,
    complaint: row.complaint,
    total: row.total.toNumber(),
    openedAt: row.openedAt,
    updatedAt: row.updatedAt,
  };
}

function toServiceOrder(row: DetailRow): ServiceOrder {
  return {
    ...toSummary(row),
    notifyCustomer: row.notifyCustomer,
    odometerIn: row.odometerIn,
    diagnosis: row.diagnosis,
    notes: row.notes,
    subtotal: row.subtotal.toNumber(),
    tax: row.tax.toNumber(),
    finishedAt: row.finishedAt,
    deliveredAt: row.deliveredAt,
    createdAt: row.createdAt,
    items: row.items.map((item) => ({
      id: item.id,
      kind: item.kind,
      serviceTypeId: item.serviceTypeId,
      partId: item.partId,
      description: item.description,
      quantity: item.quantity.toNumber(),
      unitPrice: item.unitPrice.toNumber(),
      lineTotal: item.lineTotal.toNumber(),
    })),
  };
}
