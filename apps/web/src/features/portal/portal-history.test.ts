import { describe, expect, it } from 'vitest';

import {
  buildPortalKmRuler,
  describePortalVisit,
  describePortalVisitDetail,
  toPortalVisits,
} from './portal-history';
import type { PortalOrder, PortalRepair, PortalUpcomingService } from './portal.types';

const order = (id: string, at: string, km: number | null, items: string[] = []) =>
  ({
    id,
    number: Number(id),
    status: 'delivered',
    complaint: 'Hace ruido',
    odometerIn: km,
    items: items.map((description, index) => ({ id: `${id}-${String(index)}`, description })),
    openedAt: at,
    finishedAt: at,
    deliveredAt: null,
  }) as unknown as PortalOrder;

const repair = {
  id: 'r1',
  title: 'Cigüeñal',
  startedAt: '2026-03-01',
  finishedAt: '2026-05-01',
  stages: [{}, {}, {}],
} as unknown as PortalRepair;

const due: PortalUpcomingService = {
  id: 'due-1',
  status: 'upcoming',
  serviceType: { id: 'belt', name: 'Correa' },
  dueOdometer: 90000,
  dueDate: null,
  distanceLeft: 5700,
  daysLeft: null,
};

describe('toPortalVisits', () => {
  it('puts orders and finished repairs together, newest first', () => {
    const visits = toPortalVisits(
      [order('1', '2026-01-10', 70000), order('2', '2026-08-12', 81900)],
      [repair]
    );

    expect(visits.map((visit) => visit.key)).toEqual(['order:2', 'repair:r1', 'order:1']);
  });
});

describe('describePortalVisit', () => {
  it('names an order by number and lists its first items', () => {
    const [visit] = toPortalVisits(
      [order('7', '2026-01-10', null, ['Aceite', 'Filtro', 'Revisión'])],
      []
    );

    expect(visit && describePortalVisit(visit)).toBe('Orden #7');
    expect(visit && describePortalVisitDetail(visit)).toBe('Aceite, Filtro y 1 más');
  });

  it('falls back to why the vehicle came in', () => {
    const [visit] = toPortalVisits([order('7', '2026-01-10', null)], []);

    expect(visit && describePortalVisitDetail(visit)).toBe('Hace ruido');
  });

  it('names a repair by its title and its stages', () => {
    const [visit] = toPortalVisits([], [repair]);

    expect(visit && describePortalVisit(visit)).toBe('Cigüeñal');
    expect(visit && describePortalVisitDetail(visit)).toBe('Reparación en 3 etapas');
  });
});

describe('buildPortalKmRuler', () => {
  it('spans the readings, today and the next service in steps of 10.000', () => {
    const visits = toPortalVisits(
      [order('1', '2026-01-10', 71000), order('2', '2026-08-12', 81900)],
      []
    );
    const ruler = buildPortalKmRuler(visits, 84300, [due]);

    expect(ruler?.from).toBe(70000);
    expect(ruler?.to).toBe(90000);
    expect(ruler?.marks.map((mark) => mark.percent)).toEqual([59.5, 5]);
    expect(ruler?.today?.percent).toBe(71.5);
    expect(ruler?.next).toEqual({ km: 90000, label: 'Correa', percent: 100 });
  });

  it('is empty without readings', () => {
    expect(
      buildPortalKmRuler(toPortalVisits([order('1', '2026-01-10', null)], []), 0, [])
    ).toBeNull();
  });
});
