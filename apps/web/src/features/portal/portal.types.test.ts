import { describe, expect, it } from 'vitest';

import {
  describeAppointmentTime,
  describeDueTarget,
  isStillAhead,
  progressDatesOf,
  progressStepOf,
  shopWhatsAppLink,
  splitOrders,
  splitRepairs,
  stageLabelsOf,
  toPortalTimelineStage,
} from './portal.types';
import type { PortalOrder, PortalRepair, PortalUpcomingService } from './portal.types';

const service: PortalUpcomingService = {
  id: 'due-1',
  status: 'upcoming',
  serviceType: { id: 'oil', name: 'Cambio de aceite' },
  dueOdometer: 55000,
  dueDate: '2027-04-14',
  distanceLeft: 9800,
  daysLeft: 181,
};

describe('describeDueTarget', () => {
  it('names whichever target comes first', () => {
    expect(describeDueTarget(service, 'km')).toBe('A los 55.000 km o el 14/04/2027');
  });

  it('leaves out a target the plan does not have', () => {
    expect(describeDueTarget({ ...service, dueOdometer: null }, 'km')).toBe('El 14/04/2027');
    expect(describeDueTarget({ ...service, dueDate: null }, 'hours')).toBe('A los 55.000 h');
  });
});

describe('progressStepOf', () => {
  it('keeps waiting for parts on the repair step', () => {
    expect(progressStepOf('received')).toBe(0);
    expect(progressStepOf('waiting_parts')).toBe(1);
    expect(progressStepOf('finished')).toBe(2);
    expect(progressStepOf('delivered')).toBe(3);
  });
});

describe('splitOrders', () => {
  it('takes the current visit out of the history', () => {
    const orders = [{ id: 'now' }, { id: 'before' }] as PortalOrder[];

    expect(splitOrders(orders, 'now')).toEqual({
      current: { id: 'now' },
      past: [{ id: 'before' }],
    });
    expect(splitOrders(orders, null)).toEqual({ current: null, past: orders });
  });
});

describe('describeAppointmentTime', () => {
  it('shows the day and part of it while the shop has not answered', () => {
    expect(
      describeAppointmentTime({
        scheduledAt: null,
        preferredDate: '2026-10-20',
        preferredSlot: 'morning',
      })
    ).toBe('Martes, 20 de octubre, a la mañana');
  });
});

describe('isStillAhead', () => {
  const now = new Date('2026-10-15T12:00:00Z');

  it('keeps requests and visits confirmed for later', () => {
    expect(isStillAhead({ status: 'requested', scheduledAt: null }, now)).toBe(true);
    expect(isStillAhead({ status: 'confirmed', scheduledAt: '2026-10-20T12:00:00Z' }, now)).toBe(
      true
    );
  });

  it('drops visits already held, declined or cancelled', () => {
    expect(isStillAhead({ status: 'confirmed', scheduledAt: '2026-10-14T12:00:00Z' }, now)).toBe(
      false
    );
    expect(isStillAhead({ status: 'declined', scheduledAt: null }, now)).toBe(false);
    expect(isStillAhead({ status: 'cancelled', scheduledAt: null }, now)).toBe(false);
  });
});

describe('toPortalTimelineStage', () => {
  const stage = {
    id: 's1',
    position: 0,
    title: 'Rectificado',
    customerNote: null,
    isExternal: true,
    estimatedEndDate: null,
    state: 'done' as const,
    order: { id: 'o1', number: 4, finishedAt: '2026-10-10T15:00:00.000Z' },
    estimatedAmount: 300000,
    spent: 280000,
  };

  it('shows what the order cost and when it closed', () => {
    expect(toPortalTimelineStage(stage)).toMatchObject({
      finishedAt: '2026-10-10T15:00:00.000Z',
      amount: { value: 280000, isEstimate: false },
    });
  });

  it('falls back to the estimate, and to nothing when the shop hides costs', () => {
    expect(
      toPortalTimelineStage({ ...stage, state: 'pending', order: null, spent: null })
    ).toMatchObject({ finishedAt: null, amount: { value: 300000, isEstimate: true } });
    expect(
      toPortalTimelineStage({ ...stage, spent: null, estimatedAmount: null }).amount
    ).toBeNull();
  });
});

describe('splitRepairs', () => {
  it('keeps open repairs apart from finished ones', () => {
    const repair = (id: string, status: PortalRepair['status']) => ({ id, status }) as PortalRepair;
    const { open, finished } = splitRepairs([
      repair('a', 'active'),
      repair('b', 'finished'),
      repair('c', 'on_hold'),
    ]);
    expect(open.map((item) => item.id)).toEqual(['a', 'c']);
    expect(finished.map((item) => item.id)).toEqual(['b']);
  });
});

describe('stageLabelsOf', () => {
  it('names the stage and repair of each linked order', () => {
    const repair = {
      number: 3,
      stages: [{ order: null }, { order: { id: 'o7' } }, { order: null }],
    } as unknown as PortalRepair;
    expect(stageLabelsOf([repair]).get('o7')).toBe('Etapa 2 de 3 · Reparación 03');
  });
});

describe('progressDatesOf', () => {
  it('dates drop-off, ready and pick-up, not the work itself', () => {
    expect(progressDatesOf({ openedAt: 'a', finishedAt: null, deliveredAt: null })).toEqual([
      'a',
      null,
      null,
      null,
    ]);
  });
});

describe('shopWhatsAppLink', () => {
  it('writes the greeting and the vehicle', () => {
    expect(
      shopWhatsAppLink('0981 123 456', 'María', {
        make: 'Toyota',
        model: 'Corolla',
        plate: 'ABC 123',
      })
    ).toBe(
      `https://wa.me/595981123456?text=${encodeURIComponent('Hola, soy María. Te escribo por el Toyota Corolla (ABC 123).')}`
    );
  });

  it('is null for a landline', () => {
    expect(shopWhatsAppLink('021 123 456', 'María')).toBeNull();
    expect(shopWhatsAppLink(null, 'María')).toBeNull();
  });
});
