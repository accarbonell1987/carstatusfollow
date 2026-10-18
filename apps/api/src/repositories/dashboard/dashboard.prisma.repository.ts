import type { Appointment } from '../../domain/appointment.js';
import type { ServiceOrderSummary, ServiceOrderStatus } from '../../domain/service-order.js';
import type { PrismaClient } from '../../generated/prisma/client.js';
import type { RepairJobRepository } from '../repair-jobs/repair-job.repository.js';

import type { DashboardRepository } from './dashboard.repository.js';

/** Counts and candidate rows use the same scoped predicate, but the row query is bounded. */
export class DashboardPrismaRepository implements DashboardRepository {
  constructor(
    private readonly database: PrismaClient,
    private readonly repairs: RepairJobRepository
  ) {}

  async orderActivity(shopId: string, since: Date) {
    const rows = await this.database.serviceOrder.findMany({
      where: {
        shopId,
        OR: [
          { status: { in: ['received', 'in_progress', 'waiting_parts'] } },
          { openedAt: { gte: since } },
          { deliveredAt: { gte: since } },
        ],
      },
      select: { status: true, openedAt: true, deliveredAt: true, total: true },
    });
    return rows.map((row) => ({ ...row, total: row.total.toNumber() }));
  }

  async deliveredItemTotals(shopId: string, since: Date) {
    const groups = await this.database.serviceOrderItem.groupBy({
      by: ['kind'],
      where: { shopId, serviceOrder: { status: 'delivered', deliveredAt: { gte: since } } },
      _sum: { lineTotal: true },
    });
    const totals = { labor: 0, parts: 0 };
    for (const group of groups) {
      totals[group.kind === 'labor' ? 'labor' : 'parts'] = group._sum.lineTotal?.toNumber() ?? 0;
    }
    return totals;
  }

  async confirmedVisits(shopId: string, start: Date, end: Date) {
    const rows = await this.database.appointment.findMany({
      where: { shopId, status: 'confirmed', scheduledAt: { gte: start, lt: end } },
      select: { scheduledAt: true },
    });
    return rows.flatMap((row) => (row.scheduledAt === null ? [] : [row.scheduledAt]));
  }

  async orders(shopId: string, status: ServiceOrderStatus, limit: number, oldest = false) {
    const where = { shopId, status };
    const [total, rows] = await Promise.all([
      this.database.serviceOrder.count({ where }),
      this.database.serviceOrder.findMany({
        where,
        select: {
          id: true,
          number: true,
          status: true,
          complaint: true,
          total: true,
          openedAt: true,
          updatedAt: true,
          vehicle: { select: { id: true, make: true, model: true, plate: true } },
          customer: { select: { id: true, name: true, phone: true } },
        },
        orderBy: [{ openedAt: oldest ? 'asc' : 'desc' }, { id: 'asc' }],
        take: limit,
      }),
    ]);
    const data: ServiceOrderSummary[] = rows.map((row) => ({
      ...row,
      total: row.total.toNumber(),
    }));
    return { total, data };
  }

  async appointments(
    shopId: string,
    view: 'pending' | 'upcoming',
    start: Date,
    end: Date,
    limit: number
  ) {
    const where =
      view === 'pending'
        ? { shopId, status: 'requested' as const }
        : { shopId, status: 'confirmed' as const, scheduledAt: { gte: start, lt: end } };
    const [total, rows] = await Promise.all([
      this.database.appointment.count({ where }),
      this.database.appointment.findMany({
        where,
        select: {
          id: true,
          status: true,
          reason: true,
          preferredDate: true,
          preferredSlot: true,
          scheduledAt: true,
          shopMessage: true,
          createdAt: true,
          updatedAt: true,
          vehicle: { select: { id: true, make: true, model: true, plate: true } },
          customer: { select: { id: true, name: true, phone: true, email: true } },
          serviceType: { select: { id: true, name: true } },
        },
        orderBy:
          view === 'pending'
            ? [{ preferredDate: 'asc' }, { id: 'asc' }]
            : [{ scheduledAt: 'asc' }, { id: 'asc' }],
        take: limit,
      }),
    ]);
    const data: Appointment[] = rows.map((row) => ({
      ...row,
      preferredDate: row.preferredDate.toISOString().slice(0, 10),
    }));
    return { total, data };
  }

  async *openRepairs(shopId: string) {
    const pageSize = 32;
    for (let page = 1; ; page++) {
      const batch = await this.repairs.list(shopId, { page, pageSize, status: 'open' });
      yield* batch.data;
      if (page * pageSize >= batch.total) {
        return;
      }
    }
  }
}
