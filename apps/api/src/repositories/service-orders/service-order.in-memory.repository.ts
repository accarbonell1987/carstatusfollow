import type { ConfirmedReception } from '../../domain/intake-learning.js';
import type { Page, PageQuery } from '../../domain/pagination.js';
import type {
  NewServiceOrder,
  ServiceOrder,
  ServiceOrderChanges,
  ServiceOrderItem,
  ServiceOrderItemInput,
  ServiceOrderQuery,
  ServiceOrderStatus,
  ServiceOrderStatusChange,
  ServiceOrderSummary,
} from '../../domain/service-order.js';
import { normalizePlate, type VehicleVisit } from '../../domain/vehicle.js';

import type { ServiceOrderRepository, StatusChangeRecord } from './service-order.repository.js';

type Parties = Pick<ServiceOrder, 'vehicle' | 'customer'>;

interface StoredOrder extends ServiceOrder {
  shopId: string;
}

/**
 * In-memory implementation for tests. Vehicle and customer summaries come from the callback,
 * the way the Prisma implementation joins them.
 */
export class ServiceOrderInMemoryRepository implements ServiceOrderRepository {
  private orders: StoredOrder[] = [];
  private readonly counters = new Map<string, number>();
  private nextId = 1;
  private readonly statusChanges: (ServiceOrderStatusChange & {
    shopId: string;
    orderId: string;
  })[] = [];
  /** Who made a change, by user id; tests fill it as the auth repository would. */
  readonly userNames = new Map<string, string>();

  constructor(private readonly findParties: (shopId: string, input: NewServiceOrder) => Parties) {}

  /** The vehicle's orders, as the vehicle repository reads them in tests. */
  visitsFor(shopId: string, vehicleId: string): VehicleVisit[] {
    return this.orders
      .filter((order) => order.shopId === shopId && order.vehicle.id === vehicleId)
      .map(({ id, number, status, openedAt }) => ({ id, number, status, openedAt }));
  }

  /** The customer's orders, as the customer repository reads them in tests. */
  customerVisitsFor(
    shopId: string,
    customerId: string
  ): { status: ServiceOrderStatus; openedAt: Date }[] {
    return this.orders
      .filter((order) => order.shopId === shopId && order.customer.id === customerId)
      .map(({ status, openedAt }) => ({ status, openedAt }));
  }

  list(
    shopId: string,
    { page, pageSize, search, status, vehicleId, customerId }: PageQuery & ServiceOrderQuery
  ): Promise<Page<ServiceOrderSummary>> {
    const needle = search?.toLowerCase();
    const matches = this.orders
      .filter((order) => order.shopId === shopId)
      .filter((order) => !status || order.status === status)
      .filter((order) => !vehicleId || order.vehicle.id === vehicleId)
      .filter((order) => !customerId || order.customer.id === customerId)
      .filter(
        (order) =>
          !needle ||
          String(order.number) === needle.replace(/^#/, '') ||
          (order.vehicle.plate?.includes(normalizePlate(needle)) ?? false) ||
          [order.vehicle.make, order.vehicle.model, order.customer.name, order.complaint].some(
            (value) => value?.toLowerCase().includes(needle)
          )
      )
      .sort((first, second) => second.number - first.number);
    const data = matches.slice((page - 1) * pageSize, page * pageSize).map(toSummary);
    return Promise.resolve({ data, total: matches.length, page, pageSize });
  }

  findById(shopId: string, id: string): Promise<ServiceOrder | null> {
    const found = this.find(shopId, id);
    return Promise.resolve(found ? toServiceOrder(found) : null);
  }

  listForVehicle(
    shopId: string,
    vehicleId: string,
    statuses: readonly ServiceOrderStatus[]
  ): Promise<ServiceOrder[]> {
    return Promise.resolve(
      this.orders
        .filter(
          (order) =>
            order.shopId === shopId &&
            order.vehicle.id === vehicleId &&
            statuses.includes(order.status)
        )
        .sort((first, second) => second.openedAt.getTime() - first.openedAt.getTime())
        .map(toServiceOrder)
    );
  }

  create(shopId: string, input: NewServiceOrder): Promise<ServiceOrder> {
    const number = (this.counters.get(shopId) ?? 0) + 1;
    this.counters.set(shopId, number);
    const now = new Date();
    const order: StoredOrder = {
      ...this.findParties(shopId, input),
      id: `order-${String(this.nextId++)}`,
      shopId,
      number,
      status: 'received',
      notifyCustomer: input.notifyCustomer,
      odometerIn: input.odometerIn,
      complaint: input.complaint,
      diagnosis: null,
      notes: input.notes,
      subtotal: 0,
      tax: 0,
      total: 0,
      openedAt: now,
      finishedAt: null,
      deliveredAt: null,
      createdAt: now,
      updatedAt: now,
      items: [],
    };
    this.orders.push(order);
    this.recordChange(shopId, order.id, null, 'received', input.openedById ?? null);
    return Promise.resolve(toServiceOrder(order));
  }

  update(
    shopId: string,
    id: string,
    changes: ServiceOrderChanges,
    statusChange?: StatusChangeRecord
  ): Promise<ServiceOrder | null> {
    const found = this.find(shopId, id);
    if (!found) {
      return Promise.resolve(null);
    }
    Object.assign(found, changes, { updatedAt: new Date() });
    if (statusChange && changes.status) {
      this.recordChange(shopId, id, statusChange.from, changes.status, statusChange.changedById);
    }
    return Promise.resolve(toServiceOrder(found));
  }

  listStatusChanges(shopId: string, orderId: string): Promise<ServiceOrderStatusChange[]> {
    return Promise.resolve(
      this.statusChanges
        .filter((change) => change.shopId === shopId && change.orderId === orderId)
        .map(({ id, from, to, changedBy, at }) => ({ id, from, to, changedBy, at }))
    );
  }

  private recordChange(
    shopId: string,
    orderId: string,
    from: ServiceOrderStatus | null,
    to: ServiceOrderStatus,
    changedById: string | null
  ): void {
    this.statusChanges.push({
      id: `status-change-${String(this.nextId++)}`,
      shopId,
      orderId,
      from,
      to,
      changedBy: changedById
        ? { id: changedById, name: this.userNames.get(changedById) ?? changedById }
        : null,
      at: new Date(),
    });
  }

  delete(shopId: string, id: string): Promise<boolean> {
    const before = this.orders.length;
    this.orders = this.orders.filter((order) => !(order.shopId === shopId && order.id === id));
    return Promise.resolve(this.orders.length < before);
  }

  addItem(
    shopId: string,
    orderId: string,
    item: ServiceOrderItemInput & { lineTotal: number }
  ): Promise<boolean> {
    const order = this.find(shopId, orderId);
    order?.items.push({ ...item, id: `item-${String(this.nextId++)}` });
    return Promise.resolve(order !== undefined);
  }

  updateItem(
    shopId: string,
    orderId: string,
    itemId: string,
    item: ServiceOrderItemInput & { lineTotal: number }
  ): Promise<boolean> {
    const found = this.find(shopId, orderId)?.items.find((existing) => existing.id === itemId);
    if (found) {
      Object.assign(found, item);
    }
    return Promise.resolve(found !== undefined);
  }

  countCreatedSince(shopId: string, since: Date): Promise<number> {
    return Promise.resolve(
      this.orders.filter((order) => order.shopId === shopId && order.createdAt >= since).length
    );
  }

  deleteItem(shopId: string, orderId: string, itemId: string): Promise<boolean> {
    const order = this.find(shopId, orderId);
    const before = order?.items.length ?? 0;
    if (order) {
      order.items = order.items.filter((item) => item.id !== itemId);
    }
    return Promise.resolve((order?.items.length ?? 0) < before);
  }

  /** Items carry no date here: every item counts as the reception. */
  findReception(
    shopId: string,
    id: string,
    _itemsUntil: Date
  ): Promise<Omit<ConfirmedReception, 'intake'> | null> {
    const order = this.find(shopId, id);
    return Promise.resolve(
      order
        ? {
            vehicleId: order.vehicle.id,
            odometer: order.odometerIn,
            complaint: order.complaint,
            items: order.items.map(({ kind, serviceTypeId, partId, description, quantity }) => ({
              kind,
              serviceTypeId,
              partId,
              description,
              quantity,
            })),
          }
        : null
    );
  }

  hasOrdersFor(
    shopId: string,
    owner: { vehicleId: string } | { customerId: string }
  ): Promise<boolean> {
    return Promise.resolve(
      this.orders.some(
        (order) =>
          order.shopId === shopId &&
          ('vehicleId' in owner
            ? order.vehicle.id === owner.vehicleId
            : order.customer.id === owner.customerId)
      )
    );
  }

  private find(shopId: string, id: string): StoredOrder | undefined {
    return this.orders.find((order) => order.shopId === shopId && order.id === id);
  }
}

function toSummary(order: StoredOrder): ServiceOrderSummary {
  const { id, number, status, vehicle, customer, complaint, total, openedAt, updatedAt } = order;
  return { id, number, status, vehicle, customer, complaint, total, openedAt, updatedAt };
}

function toServiceOrder({ shopId: _shopId, items, ...order }: StoredOrder): ServiceOrder {
  return { ...order, items: items.map((item: ServiceOrderItem) => ({ ...item })) };
}
