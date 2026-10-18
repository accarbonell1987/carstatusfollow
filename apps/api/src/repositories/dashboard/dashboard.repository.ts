import type { Appointment } from '../../domain/appointment.js';
import type { RepairJobRecord } from '../../domain/repair-job.js';
import type { ServiceOrderSummary, ServiceOrderStatus } from '../../domain/service-order.js';
import type { AppointmentRepository } from '../appointments/appointment.repository.js';
import type { RepairJobRepository } from '../repair-jobs/repair-job.repository.js';
import type { ServiceOrderRepository } from '../service-orders/service-order.repository.js';

export interface DashboardRepository {
  orders(
    shopId: string,
    status: ServiceOrderStatus,
    limit: number,
    oldest?: boolean
  ): Promise<{ total: number; data: ServiceOrderSummary[] }>;
  appointments(
    shopId: string,
    view: 'pending' | 'upcoming',
    start: Date,
    end: Date,
    limit: number
  ): Promise<{ total: number; data: Appointment[] }>;
  openRepairs(shopId: string): AsyncIterable<RepairJobRecord>;
}

/** Test adapter: page through scoped lists, retaining only the best candidates, never a truncated tie sample. */
export class DashboardListRepository implements DashboardRepository {
  constructor(
    private readonly ordersRepository: ServiceOrderRepository,
    private readonly appointmentRepository: AppointmentRepository,
    private readonly repairRepository: RepairJobRepository
  ) {}

  async orders(shopId: string, status: ServiceOrderStatus, limit: number, oldest = false) {
    const pageSize = 32;
    const data: ServiceOrderSummary[] = [];
    let total = 0;
    for (let page = 1; ; page++) {
      const batch = await this.ordersRepository.list(shopId, { page, pageSize, status });
      total = batch.total;
      for (const row of batch.data) {
        data.push(row);
        data.sort(
          (a, b) =>
            (oldest
              ? a.openedAt.getTime() - b.openedAt.getTime()
              : b.openedAt.getTime() - a.openedAt.getTime()) || a.id.localeCompare(b.id)
        );
        if (data.length > limit) {
          data.pop();
        }
      }
      if (page * pageSize >= total) {
        return { total, data };
      }
    }
  }

  async appointments(
    shopId: string,
    view: 'pending' | 'upcoming',
    start: Date,
    end: Date,
    limit: number
  ) {
    const pageSize = 32;
    const data: Appointment[] = [];
    let total = 0;
    for (let page = 1; ; page++) {
      const batch = await this.appointmentRepository.list(shopId, {
        view,
        startOfToday: start,
        page,
        pageSize,
      });
      for (const row of batch.data) {
        if (
          view === 'upcoming' &&
          (row.scheduledAt === null || row.scheduledAt < start || row.scheduledAt >= end)
        ) {
          continue;
        }
        total++;
        data.push(row);
        data.sort((a, b) =>
          view === 'pending'
            ? a.preferredDate.localeCompare(b.preferredDate) || a.id.localeCompare(b.id)
            : (a.scheduledAt?.getTime() ?? 0) - (b.scheduledAt?.getTime() ?? 0) ||
              a.id.localeCompare(b.id)
        );
        if (data.length > limit) {
          data.pop();
        }
      }
      if (page * pageSize >= batch.total) {
        return { total: view === 'pending' ? batch.total : total, data };
      }
    }
  }

  async *openRepairs(shopId: string): AsyncIterable<RepairJobRecord> {
    const pageSize = 32;
    for (let page = 1; ; page++) {
      const batch = await this.repairRepository.list(shopId, { page, pageSize, status: 'open' });
      yield* batch.data;
      if (page * pageSize >= batch.total) {
        return;
      }
    }
  }
}
