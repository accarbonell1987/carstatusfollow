import { describe, expect, it } from 'vitest';

import { describeDueTarget, progressStepOf, splitOrders } from './portal.types';
import type { PortalOrder, PortalUpcomingService } from './portal.types';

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
