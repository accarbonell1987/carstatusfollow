import { describe, expect, it } from 'vitest';

import type { Appointment } from '../domain/appointment.js';
import type { RepairJobRecord } from '../domain/repair-job.js';
import type { ServiceOrderSummary, ServiceOrderStatus } from '../domain/service-order.js';
import { createShopLogoLinker } from '../domain/shop.js';
import type { DashboardRepository, OrderActivity } from '../repositories/dashboard/index.js';
import { ShopInMemoryRepository } from '../repositories/shops/index.js';

import { DashboardService } from './dashboard.service.js';
import type { MaintenanceDueService } from './maintenance-due.service.js';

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

const pendingVisit = (id: string, preferredDate: string): Appointment => ({
  id,
  status: 'requested',
  customer: { ...customer, email: null },
  vehicle,
  serviceType: null,
  reason: null,
  preferredDate,
  preferredSlot: 'morning',
  scheduledAt: null,
  shopMessage: null,
  createdAt: openedAt,
  updatedAt: openedAt,
});

const noMaintenance = {
  list: () => Promise.resolve({ data: [], total: 0, page: 1, pageSize: 5000 }),
};

function createRepository(
  repairs: RepairJobRecord[],
  orders: ServiceOrderSummary[],
  visits: Appointment[],
  activity: OrderActivity[] = []
): DashboardRepository {
  return {
    orderActivity: () => Promise.resolve(activity),
    deliveredItemTotals: () => Promise.resolve({ labor: 70, parts: 30 }),
    confirmedVisits: (_shopId, start, end) =>
      Promise.resolve(
        visits.flatMap((visit) =>
          visit.status === 'confirmed' &&
          visit.scheduledAt !== null &&
          visit.scheduledAt >= start &&
          visit.scheduledAt < end
            ? [visit.scheduledAt]
            : []
        )
      ),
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
      new ShopInMemoryRepository(createShopLogoLinker('https://api.test/api')),
      noMaintenance,
      () => new Date('2026-10-15T12:00:00Z')
    ).getSummary('shop-1', 'owner');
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
      new ShopInMemoryRepository(createShopLogoLinker('https://api.test/api')),
      noMaintenance,
      () => new Date('2026-10-15T12:00:00Z')
    ).getSummary('shop-1', 'owner');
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

  it('builds weekly, workload, agenda and maintenance figures by role', async () => {
    // Thursday 2026-10-15 in Buenos Aires; the eight weeks start Monday 2026-08-24.
    const now = () => new Date('2026-10-15T12:00:00Z');
    const activity: OrderActivity[] = [
      {
        status: 'in_progress',
        openedAt: new Date('2026-10-14T12:00:00Z'),
        deliveredAt: null,
        total: 0,
      },
      {
        status: 'waiting_parts',
        openedAt: new Date('2026-10-01T12:00:00Z'),
        deliveredAt: null,
        total: 0,
      },
      {
        status: 'delivered',
        openedAt: new Date('2026-10-06T12:00:00Z'),
        deliveredAt: new Date('2026-10-13T12:00:00Z'),
        total: 1500,
      },
      // Delivered before the window: counts nowhere.
      {
        status: 'delivered',
        openedAt: new Date('2026-08-01T12:00:00Z'),
        deliveredAt: new Date('2026-08-02T12:00:00Z'),
        total: 999,
      },
    ];
    const visits: Appointment[] = [
      {
        ...pendingVisit('a1', '2026-10-16'),
        status: 'confirmed',
        scheduledAt: new Date('2026-10-16T12:00:00Z'),
      },
      {
        ...pendingVisit('a2', '2026-10-16'),
        status: 'confirmed',
        scheduledAt: new Date('2026-10-16T18:00:00Z'),
      },
    ];
    const maintenance = {
      list: () =>
        Promise.resolve({
          data: [
            { status: 'overdue', snoozed: false },
            { status: 'overdue', snoozed: true },
            { status: 'upcoming', snoozed: false },
          ] as unknown as Awaited<ReturnType<MaintenanceDueService['list']>>['data'],
          total: 3,
          page: 1,
          pageSize: 5000,
        }),
    };
    const service = new DashboardService(
      createRepository([], [], visits, activity),
      new ShopInMemoryRepository(createShopLogoLinker('https://api.test/api')),
      maintenance,
      now
    );

    const owner = (await service.getSummary('shop-1', 'owner')).stats;
    expect(owner.weeks).toHaveLength(8);
    expect(owner.weeks[0]?.weekStart).toBe('2026-08-24');
    expect(owner.weeks[7]).toEqual({
      weekStart: '2026-10-12',
      opened: 1,
      delivered: 1,
      revenue: 1500,
    });
    expect(owner.weeks[6]).toEqual({
      weekStart: '2026-10-05',
      opened: 1,
      delivered: 0,
      revenue: 0,
    });
    expect(owner.workload).toEqual([
      { bucket: '0-2', inProgress: 1, waitingParts: 0 },
      { bucket: '3-7', inProgress: 0, waitingParts: 0 },
      { bucket: '8-14', inProgress: 0, waitingParts: 1 },
      { bucket: '15+', inProgress: 0, waitingParts: 0 },
    ]);
    expect(owner.agenda?.[1]).toEqual({ date: '2026-10-16', morning: 1, afternoon: 1 });
    expect(owner.maintenance).toEqual({ overdue: 1, due: 0, upcoming: 1 });
    expect(owner.mix).toEqual({ labor: 70, parts: 30 });

    const desk = (await service.getSummary('shop-1', 'front_desk')).stats;
    expect(desk.weeks[7]?.revenue).toBeNull();
    expect(desk.mix).toBeNull();
    expect(desk.agenda).not.toBeNull();

    const mechanic = (await service.getSummary('shop-1', 'mechanic')).stats;
    expect(mechanic.workload[0]?.inProgress).toBe(1);
    expect(mechanic.agenda).toBeNull();
    expect(mechanic.maintenance).toBeNull();
    expect(mechanic.mix).toBeNull();
  });
});
