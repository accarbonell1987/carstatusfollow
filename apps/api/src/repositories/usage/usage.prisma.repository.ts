import {
  daysBefore,
  isPortalLinkSource,
  toUtcDay,
  type ActivityMark,
  type NewUsageEvent,
  type PortalLinkSource,
  type ShopUsage,
} from '../../domain/usage.js';
import type { PrismaClient } from '../../generated/prisma/client.js';

import type { UsageRepository } from './usage.repository.js';

type SourceCounts = ShopUsage['customers']['signIns30dBySource'];

/** What "open" means on the board: the order is in the shop and not finished yet. */
const OPEN_STATUSES = ['received', 'in_progress', 'waiting_parts'] as const;

/** Counts keyed by shop, read with a default of zero for shops without rows. */
class ShopCounter {
  private readonly counts = new Map<string, number>();

  add(shopId: string, amount = 1): void {
    this.counts.set(shopId, (this.counts.get(shopId) ?? 0) + amount);
  }

  get(shopId: string): number {
    return this.counts.get(shopId) ?? 0;
  }
}

function emptySourceCounts(): SourceCounts {
  return { email: 0, shop_link: 0, qr: 0, unknown: 0 };
}

/**
 * Aggregates with groupBy so each number is one query over an index, whatever the number of
 * shops. The 30-day queries run together; none of them is on a request path people wait on.
 */
export class UsagePrismaRepository implements UsageRepository {
  constructor(private readonly database: PrismaClient) {}

  async markActive({ day, ...mark }: ActivityMark): Promise<void> {
    // skipDuplicates: two API processes (or a restart) marking the same day both succeed.
    await this.database.activityDay.createMany({
      data: [{ ...mark, day: new Date(`${day}T00:00:00Z`) }],
      skipDuplicates: true,
    });
  }

  async addEvent(event: NewUsageEvent): Promise<void> {
    await this.database.usageEvent.create({
      data: {
        shopId: event.shopId,
        actorKind: event.actorKind,
        actorId: event.actorId,
        name: event.name,
        source: event.source ?? null,
      },
    });
  }

  async getShopUsage(now: Date): Promise<ShopUsage[]> {
    const since30 = new Date(`${toUtcDay(daysBefore(now, 29))}T00:00:00Z`);
    const since7 = toUtcDay(daysBefore(now, 6));
    const database = this.database;

    const [
      shops,
      members,
      customers,
      vehicles,
      activeActors,
      lastActive,
      staffDays,
      portalCustomers,
      signIns,
      orders,
      ordersByStatus,
      ordersOpened,
      ordersDelivered,
      firstDelivered,
      appointments,
      repairJobs,
      repairJobsOpened,
    ] = await Promise.all([
      database.shop.findMany({
        select: { id: true, tenantId: true, name: true, createdAt: true },
        orderBy: { createdAt: 'asc' },
      }),
      database.membership.groupBy({ by: ['shopId'], _count: { _all: true } }),
      database.customer.groupBy({ by: ['shopId'], _count: { _all: true } }),
      database.vehicle.groupBy({ by: ['shopId'], _count: { _all: true } }),
      database.activityDay.groupBy({
        by: ['shopId', 'actorKind', 'actorId'],
        where: { day: { gte: since30 } },
        _max: { day: true },
      }),
      database.activityDay.groupBy({ by: ['shopId', 'actorKind'], _max: { day: true } }),
      database.activityDay.groupBy({
        by: ['shopId', 'day'],
        where: { actorKind: 'staff', day: { gte: since30 } },
      }),
      database.portalSession.groupBy({ by: ['shopId', 'customerId'] }),
      database.usageEvent.groupBy({
        by: ['shopId', 'source'],
        where: { name: 'portal_session_opened', createdAt: { gte: since30 } },
        _count: { _all: true },
      }),
      database.serviceOrder.groupBy({
        by: ['shopId'],
        _count: { _all: true },
        _min: { openedAt: true },
        _max: { openedAt: true },
      }),
      database.serviceOrder.groupBy({
        by: ['shopId', 'status'],
        where: { status: { in: [...OPEN_STATUSES, 'finished'] } },
        _count: { _all: true },
      }),
      database.serviceOrder.groupBy({
        by: ['shopId'],
        where: { openedAt: { gte: since30 } },
        _count: { _all: true },
      }),
      database.serviceOrder.groupBy({
        by: ['shopId'],
        where: { deliveredAt: { gte: since30 } },
        _count: { _all: true },
      }),
      database.serviceOrder.groupBy({
        by: ['shopId'],
        where: { deliveredAt: { not: null } },
        _min: { deliveredAt: true },
      }),
      database.appointment.groupBy({
        by: ['shopId', 'status'],
        where: { createdAt: { gte: since30 } },
        _count: { _all: true },
      }),
      database.repairJob.groupBy({ by: ['shopId'], _count: { _all: true } }),
      database.repairJob.groupBy({
        by: ['shopId'],
        where: { createdAt: { gte: since30 } },
        _count: { _all: true },
      }),
    ]);

    const countOf = (rows: { shopId: string; _count: { _all: number } }[]): ShopCounter => {
      const counter = new ShopCounter();
      rows.forEach((row) => {
        counter.add(row.shopId, row._count._all);
      });
      return counter;
    };
    const rowOf = <T extends { shopId: string }>(rows: T[]) => {
      const byShop = new Map(rows.map((row) => [row.shopId, row]));
      return (shopId: string): T | undefined => byShop.get(shopId);
    };

    const staff7 = new ShopCounter();
    const staff30 = new ShopCounter();
    const customers30 = new ShopCounter();
    activeActors.forEach((row) => {
      const isStaff = row.actorKind === 'staff';
      (isStaff ? staff30 : customers30).add(row.shopId);
      const lastDay = row._max.day ? toUtcDay(row._max.day) : '';
      if (isStaff && lastDay >= since7) {
        staff7.add(row.shopId);
      }
    });
    const lastActiveOn = (shopId: string, actorKind: 'staff' | 'customer'): string | null => {
      const row = lastActive.find(
        (candidate) => candidate.shopId === shopId && candidate.actorKind === actorKind
      );
      return row?._max.day ? toUtcDay(row._max.day) : null;
    };
    const staffDayCount = new ShopCounter();
    staffDays.forEach((row) => {
      staffDayCount.add(row.shopId);
    });
    const portalCustomerCount = new ShopCounter();
    portalCustomers.forEach((row) => {
      portalCustomerCount.add(row.shopId);
    });

    const sourcesByShop = new Map<string, SourceCounts>();
    signIns.forEach((row) => {
      const counts = sourcesByShop.get(row.shopId) ?? emptySourceCounts();
      const source: PortalLinkSource | 'unknown' = isPortalLinkSource(row.source)
        ? row.source
        : 'unknown';
      counts[source] += row._count._all;
      sourcesByShop.set(row.shopId, counts);
    });

    const memberCount = countOf(members);
    const customerCount = countOf(customers);
    const vehicleCount = countOf(vehicles);
    const orderRow = rowOf(orders);
    const openedCount = countOf(ordersOpened);
    const deliveredCount = countOf(ordersDelivered);
    const firstDeliveredRow = rowOf(firstDelivered);
    const repairJobCount = countOf(repairJobs);
    const repairJobOpenedCount = countOf(repairJobsOpened);
    const appointmentCount = (shopId: string, status: string): number =>
      appointments.find((row) => row.shopId === shopId && row.status === status)?._count._all ?? 0;
    const inProgressCount = new ShopCounter();
    const readyCount = new ShopCounter();
    ordersByStatus.forEach((row) => {
      (row.status === 'finished' ? readyCount : inProgressCount).add(row.shopId, row._count._all);
    });

    return shops.map((shop) => {
      const order = orderRow(shop.id);
      return {
        shopId: shop.id,
        tenantId: shop.tenantId,
        name: shop.name,
        createdAt: shop.createdAt,
        staff: {
          members: memberCount.get(shop.id),
          active7d: staff7.get(shop.id),
          active30d: staff30.get(shop.id),
          activeDays30d: staffDayCount.get(shop.id),
          lastActiveOn: lastActiveOn(shop.id, 'staff'),
        },
        customers: {
          total: customerCount.get(shop.id),
          withPortal: portalCustomerCount.get(shop.id),
          active30d: customers30.get(shop.id),
          lastActiveOn: lastActiveOn(shop.id, 'customer'),
          signIns30dBySource: sourcesByShop.get(shop.id) ?? emptySourceCounts(),
        },
        vehicles: vehicleCount.get(shop.id),
        orders: {
          total: order?._count._all ?? 0,
          inProgress: inProgressCount.get(shop.id),
          readyForPickup: readyCount.get(shop.id),
          opened30d: openedCount.get(shop.id),
          delivered30d: deliveredCount.get(shop.id),
          firstOpenedAt: order?._min.openedAt ?? null,
          firstDeliveredAt: firstDeliveredRow(shop.id)?._min.deliveredAt ?? null,
          lastOpenedAt: order?._max.openedAt ?? null,
        },
        appointments30d: {
          requested: appointmentCount(shop.id, 'requested'),
          confirmed: appointmentCount(shop.id, 'confirmed'),
          declined: appointmentCount(shop.id, 'declined'),
          cancelled: appointmentCount(shop.id, 'cancelled'),
        },
        repairJobs: {
          total: repairJobCount.get(shop.id),
          opened30d: repairJobOpenedCount.get(shop.id),
        },
      };
    });
  }
}
