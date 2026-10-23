import { describe, expect, it } from 'vitest';

import {
  buildKmRuler,
  describeVisitDetail,
  describeVisitTitle,
  groupVisits,
  summarizeVisits,
  toHistoryVisits,
  type HistoryVisit,
} from './history-tree';
import type { RepairJob, TimelineOrder, VehicleTimeline } from './vehicle-history.types';

import type { MaintenanceDue } from '@/types/entities';

const now = new Date('2026-10-22T12:00:00Z');

const order = (
  id: string,
  openedAt: string,
  odometerIn: number | null,
  overrides: Partial<TimelineOrder> = {}
): TimelineOrder =>
  ({
    id,
    number: Number(id.replace(/\D/g, '')),
    status: 'delivered',
    openedAt,
    odometerIn,
    complaint: null,
    diagnosis: null,
    total: 0,
    items: [],
    intake: null,
    ...overrides,
  }) as TimelineOrder;

const repair = (id: string, startedAt: string, stageOrderIds: string[]): RepairJob =>
  ({
    id,
    number: 2,
    title: 'Motor fundido',
    startedAt,
    progress: { done: 1, total: 3, percent: 33 },
    stages: stageOrderIds.map((orderId, index) => ({
      id: `s${String(index)}`,
      order: { id: orderId },
    })),
  }) as unknown as RepairJob;

const timeline = (overrides: Partial<VehicleTimeline> = {}): VehicleTimeline =>
  ({
    orders: [
      order('o3', '2026-10-01T10:00:00Z', 84_300),
      order('o2', '2026-06-01T10:00:00Z', 81_000),
      order('o1', '2024-01-01T10:00:00Z', 61_200),
    ],
    repairs: [repair('r1', '2026-05-20T10:00:00Z', ['o2'])],
    upcoming: null,
    totals: {},
    supplies: [],
    ...overrides,
  }) as VehicleTimeline;

const keys = (visits: HistoryVisit[]) => visits.map((visit) => visit.key);

describe('toHistoryVisits', () => {
  it('folds a stage order under its repair and lists the rest newest first', () => {
    const visits = toHistoryVisits(timeline(), 'all', 'all', now);

    expect(keys(visits)).toEqual(['order-o3', 'repair-r1', 'order-o1']);
    const folded = visits[1];
    expect(folded?.kind === 'repair' ? folded.stageOrders.map((each) => each.id) : []).toEqual([
      'o2',
    ]);
    expect(folded?.km).toBe(81_000);
  });

  it('narrows by kind and period, and lists every order without repairs in the plan', () => {
    expect(keys(toHistoryVisits(timeline(), 'orders', 'all', now))).toEqual([
      'order-o3',
      'order-o1',
    ]);
    expect(keys(toHistoryVisits(timeline(), 'all', '365', now))).toEqual(['order-o3', 'repair-r1']);
    expect(keys(toHistoryVisits(timeline({ repairs: null }), 'all', 'all', now))).toEqual([
      'order-o3',
      'order-o2',
      'order-o1',
    ]);
  });
});

describe('groupVisits', () => {
  const visits = toHistoryVisits(timeline(), 'all', 'all', now);

  it('groups by year, by stretch of km, or repairs before orders', () => {
    expect(groupVisits(visits, 'date').map((group) => group.label)).toEqual(['2026', '2024']);
    expect(groupVisits(visits, 'km').map((group) => group.label)).toEqual([
      '80.000 – 90.000 km',
      '60.000 – 70.000 km',
    ]);
    expect(groupVisits(visits, 'kind').map((group) => group.label)).toEqual([
      'Reparaciones por etapas',
      'Órdenes',
    ]);
  });

  it('puts visits without a reading last when grouping by km', () => {
    const unread = toHistoryVisits(
      timeline({ orders: [order('o9', '2026-01-01T00:00:00Z', null)], repairs: [] }),
      'all',
      'all',
      now
    );

    expect(groupVisits([...visits, ...unread], 'km').at(-1)?.label).toBe('Sin kilometraje');
  });
});

describe('summarizeVisits', () => {
  it('adds up finished work only, split into labor and parts, and the km between visits', () => {
    const visits = toHistoryVisits(
      timeline({
        orders: [
          order('o3', '2026-10-01T10:00:00Z', 84_000, { status: 'in_progress', total: 900 }),
          order('o2', '2026-06-01T10:00:00Z', 80_000, {
            total: 330,
            items: [
              { kind: 'labor', lineTotal: 100 },
              { kind: 'part', lineTotal: 200 },
            ] as TimelineOrder['items'],
          }),
          order('o1', '2024-01-01T10:00:00Z', 60_000, { total: 50 }),
        ],
      }),
      'all',
      'all',
      now
    );

    expect(summarizeVisits(visits)).toEqual({
      visitCount: 3,
      spent: 380,
      labor: 100,
      parts: 200,
      everyKm: 12_000,
    });
  });
});

describe('buildKmRuler', () => {
  it('spans round stretches around the readings and the next service', () => {
    const visits = toHistoryVisits(timeline(), 'all', 'all', now);
    const due = {
      dueOdometer: 90_000,
      serviceType: { id: 'st', name: 'Correa de distribución' },
    } as MaintenanceDue;

    const ruler = buildKmRuler(visits, [due]);

    expect(ruler).toMatchObject({ from: 60_000, to: 90_000 });
    expect(ruler?.next).toEqual({ km: 90_000, label: 'Correa de distribución', percent: 100 });
    expect(ruler?.marks.map((mark) => Math.round(mark.percent))).toEqual([81, 70, 4]);
  });

  it('has nothing to show without readings', () => {
    expect(buildKmRuler([], null)).toBeNull();
  });
});

describe('describeVisitTitle', () => {
  it('names an order by its number and first line of the request', () => {
    const [visit] = toHistoryVisits(
      timeline({
        orders: [order('o42', '2026-10-01T10:00:00Z', null, { complaint: 'Frenos\nY ruido' })],
        repairs: [],
      }),
      'all',
      'all',
      now
    );

    expect(visit ? describeVisitTitle(visit) : '').toBe('Orden #42 · Frenos');
  });
});

describe('describeVisitDetail', () => {
  const visitOf = (overrides: Partial<TimelineOrder>): HistoryVisit =>
    ({
      kind: 'order',
      order: order('o1', '2026-10-01T12:00:00Z', 1000, overrides),
    }) as HistoryVisit;

  it('prefers the diagnosis', () => {
    expect(describeVisitDetail(visitOf({ diagnosis: 'Pastillas gastadas\nOtra línea' }))).toBe(
      'Pastillas gastadas'
    );
  });

  it('names the items when nothing was written', () => {
    const items = [{ description: 'Filtro' }, { description: 'Aceite' }] as TimelineOrder['items'];
    expect(describeVisitDetail(visitOf({ items }))).toBe('Filtro, Aceite');
    expect(describeVisitDetail(visitOf({}))).toBeNull();
  });
});
