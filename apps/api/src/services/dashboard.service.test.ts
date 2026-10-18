import { describe, expect, it } from 'vitest';

import type { Appointment } from '../domain/appointment.js';
import type { RepairJobRecord } from '../domain/repair-job.js';
import type { ServiceOrderSummary, ServiceOrderStatus } from '../domain/service-order.js';
import type { DashboardRepository } from '../repositories/dashboard/index.js';
import { ShopInMemoryRepository } from '../repositories/shops/index.js';

import { DashboardService } from './dashboard.service.js';

const vehicle = { id: 'vehicle-1', make: 'Fiat', model: 'Uno', plate: null };
const customer = { id: 'customer-1', name: 'Ana', phone: null };
const openedAt = new Date('2026-10-01T12:00:00Z');
const order = (id: string, status: ServiceOrderStatus): ServiceOrderSummary => ({
  id,
  number: Number(id.slice(1)),
  status,
  vehicle,
  customer,
  complaint: 'Noise',
  total: 0,
  openedAt,
  updatedAt: openedAt,
});
const repair = (
  id: string,
  estimatedEndDate: string | null,
  holdReason: string | null,
  status: 'open' | 'finished' | 'cancelled' = 'open'
): RepairJobRecord => ({
  id,
  number: Number(id.slice(1)),
  vehicle,
  customer,
  title: `Repair ${id}`,
  summary: null,
  estimatedEndDate,
  areCostsVisible: true,
  holdReason,
  cancelledAt: status === 'cancelled' ? openedAt : null,
  startedAt: openedAt,
  createdAt: openedAt,
  updatedAt: openedAt,
  stages: [
    {
      id: `stage-${id}`,
      position: 0,
      title: 'Inspect',
      customerNote: null,
      isExternal: false,
      estimatedAmount: null,
      estimatedEndDate: null,
      isSkipped: false,
      order:
        status === 'finished'
          ? {
              id: 'done',
              number: 1,
              status: 'finished',
              total: 0,
              laborTotal: 0,
              partsTotal: 0,
              openedAt,
              finishedAt: openedAt,
            }
          : null,
    },
  ],
});

function createRepository(
  repairs: RepairJobRecord[],
  orders: ServiceOrderSummary[],
  visits: Appointment[]
): DashboardRepository {
  return {
    orders: (_shopId, status, limit) =>
      Promise.resolve({
        total: orders.filter((item) => item.status === status).length,
        data: orders.filter((item) => item.status === status).slice(0, limit),
      }),
    appointments: (_shopId, view, start, end, limit) => {
      const filtered = visits.filter((visit) =>
        view === 'pending'
          ? visit.status === 'requested'
          : visit.status === 'confirmed' &&
            visit.scheduledAt !== null &&
            visit.scheduledAt >= start &&
            visit.scheduledAt < end
      );
      return Promise.resolve({ total: filtered.length, data: filtered.slice(0, limit) });
    },
    openRepairs: async function* () {
      for (const item of repairs) {
        yield await Promise.resolve(item);
      }
    },
  };
}

describe('DashboardService', () => {
  it('keeps only the best repair candidates across >40 tied rows', async () => {
    const jobs = Array.from({ length: 45 }, (_, index) =>
      repair(`r${String(44 - index).padStart(2, '0')}`, '2026-10-14', 'Awaiting decision')
    );
    const summary = await new DashboardService(
      createRepository(jobs, [], []),
      new ShopInMemoryRepository(),
      () => new Date('2026-10-15T12:00:00Z')
    ).getSummary('shop-1');
    expect(summary.attention.map(({ id }) => id)).toEqual(
      Array.from({ length: 8 }, (_, index) => `r${String(index).padStart(2, '0')}`)
    );
    expect(summary.repairs.map(({ id }) => id)).toEqual(
      Array.from({ length: 6 }, (_, index) => `r${String(index).padStart(2, '0')}`)
    );
  });
  it('counts full lists, prioritizes and deduplicates cases, and excludes closed repairs', async () => {
    const orders = [
      order('o1', 'waiting_parts'),
      ...Array.from({ length: 11 }, (_, index) => order(`o${String(index + 2)}`, 'received')),
      order('o20', 'finished'),
      order('o21', 'cancelled'),
    ];
    const repairs = [
      repair('r1', '2026-10-14', 'Waiting for approval'),
      repair('r2', null, 'Awaiting supplier'),
      repair('r3', '2026-10-15', null),
      repair('r4', '2026-10-14', null, 'finished'),
      repair('r5', '2026-10-14', null, 'cancelled'),
    ];
    const summary = await new DashboardService(
      createRepository(repairs, orders, []),
      new ShopInMemoryRepository(),
      () => new Date('2026-10-15T12:00:00Z')
    ).getSummary('shop-1');
    expect(summary.counts).toEqual({
      openOrders: 12,
      inProgressOrders: 0,
      waitingPartsOrders: 1,
      readyForDeliveryOrders: 1,
      todayAppointments: 0,
      pendingRequests: 0,
    });
    expect(summary.attention.map(({ id, reason }) => [id, reason]).slice(0, 3)).toEqual([
      ['r1', 'overdue_repair'],
      ['r2', 'paused_repair'],
      ['o1', 'waiting_parts'],
    ]);
    expect(summary.attention).toHaveLength(8);
    expect(summary.attention.filter(({ id }) => id === 'r1')).toHaveLength(1);
    expect(summary.attention[0]?.customer).toEqual({ id: 'customer-1', name: 'Ana' });
    expect(summary.attention[0]?.vehicle).toEqual(vehicle);
    expect(summary.attention[2]?.customer).toEqual({ id: 'customer-1', name: 'Ana' });
    expect(summary.repairs.map(({ id }) => id)).toEqual(['r1', 'r2', 'r3']);
    expect(summary.repairs[0]?.progress).toEqual({ done: 0, total: 1, percent: 0 });
    expect(summary.repairs[0]?.vehicle).toEqual(vehicle);
    expect(summary.repairs[0]?.currentStageTitle).toBe('Inspect');
  });
});
