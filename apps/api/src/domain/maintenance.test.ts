import { describe, expect, it } from 'vitest';

import {
  addMonths,
  assessDue,
  calendarDateIn,
  compareByUrgency,
  nextDueOf,
  ruleFor,
  type MaintenanceDueRecord,
} from './maintenance.js';

const windows = { reminderDistanceWindow: 500, reminderDaysWindow: 15 };

function record(changes: Partial<MaintenanceDueRecord> & { currentOdometer?: number }) {
  const { currentOdometer = 40000, ...rest } = changes;
  return {
    id: 'due-1',
    vehicle: {
      id: 'vehicle-1',
      make: 'Fiat',
      model: 'Cronos',
      plate: 'AB123CD',
      usageUnit: 'km',
      currentOdometer,
    },
    customer: { id: 'customer-1', name: 'Ana', phone: null, notifyOptIn: true },
    serviceType: { id: 'service-1', name: 'Aceite' },
    ruleId: 'rule-1',
    lastDoneAt: new Date('2026-04-15T12:00:00Z'),
    lastDoneOdometer: 30000,
    dueOdometer: null,
    dueDate: null,
    snoozedUntil: null,
    ...rest,
  } satisfies MaintenanceDueRecord;
}

describe('calendarDateIn', () => {
  it('uses the shop timezone, not UTC', () => {
    // 01:30 UTC is still the previous evening in Buenos Aires (UTC-3).
    const instant = new Date('2026-10-15T01:30:00Z');

    expect(calendarDateIn(instant, 'America/Argentina/Buenos_Aires')).toBe('2026-10-14');
    expect(calendarDateIn(instant, 'UTC')).toBe('2026-10-15');
  });
});

describe('addMonths', () => {
  it('adds calendar months across years', () => {
    expect(addMonths('2026-10-15', 6)).toBe('2027-04-15');
  });

  it('lands the 31st on the last day of a shorter month', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2028-01-31', 1)).toBe('2028-02-29');
  });
});

describe('nextDueOf', () => {
  it('sets both targets from the visit', () => {
    expect(nextDueOf({ everyDistance: 10000, everyMonths: 6 }, '2026-10-15', 45200)).toEqual({
      dueOdometer: 55200,
      dueDate: '2027-04-15',
    });
  });

  it('leaves the distance target out when the reading is unknown', () => {
    expect(nextDueOf({ everyDistance: 10000, everyMonths: null }, '2026-10-15', null)).toEqual({
      dueOdometer: null,
      dueDate: null,
    });
  });
});

describe('ruleFor', () => {
  const shopWide = { id: 'all', vehicleType: null, vehicleId: null, active: true };
  const forTrucks = { id: 'trucks', vehicleType: 'truck' as const, vehicleId: null, active: true };
  const truck = { id: 'truck-1', type: 'truck' as const };
  const car = { id: 'car-1', type: 'car' as const };

  it('prefers the rule written for the vehicle type', () => {
    expect(ruleFor([shopWide, forTrucks], truck)?.id).toBe('trucks');
    expect(ruleFor([shopWide, forTrucks], car)?.id).toBe('all');
  });

  it('ignores inactive rules', () => {
    expect(ruleFor([{ ...forTrucks, active: false }, shopWide], truck)?.id).toBe('all');
    expect(ruleFor([{ ...shopWide, active: false }], car)).toBeUndefined();
  });

  it('prefers the rule of the vehicle itself, and only for that vehicle', () => {
    const ownRule = { id: 'own', vehicleType: null, vehicleId: 'truck-1', active: true };

    expect(ruleFor([shopWide, forTrucks, ownRule], truck)?.id).toBe('own');
    expect(ruleFor([shopWide, forTrucks, ownRule], { id: 'truck-2', type: 'truck' })?.id).toBe(
      'trucks'
    );
  });

  it('applies nothing when the vehicle has the service taken off', () => {
    const takenOff = { id: 'own', vehicleType: null, vehicleId: 'truck-1', active: false };

    expect(ruleFor([shopWide, forTrucks, takenOff], truck)).toBeUndefined();
  });
});

describe('assessDue', () => {
  const today = '2026-10-15';

  it('is overdue once the odometer reaches the target', () => {
    const due = assessDue(record({ dueOdometer: 40000 }), today, windows);

    expect(due).toMatchObject({ status: 'overdue', distanceLeft: 0 });
  });

  it('is overdue the day after the due date, due on the day itself', () => {
    expect(assessDue(record({ dueDate: '2026-10-14' }), today, windows).status).toBe('overdue');
    expect(assessDue(record({ dueDate: today }), today, windows)).toMatchObject({
      status: 'due',
      daysLeft: 0,
    });
  });

  it('is due when either target is inside the window', () => {
    expect(assessDue(record({ dueOdometer: 40400 }), today, windows).status).toBe('due');
    expect(
      assessDue(record({ dueOdometer: 50000, dueDate: '2026-10-25' }), today, windows).status
    ).toBe('due');
  });

  it('is upcoming when both targets are far', () => {
    const due = assessDue(record({ dueOdometer: 50000, dueDate: '2027-04-15' }), today, windows);

    expect(due).toMatchObject({ status: 'upcoming', distanceLeft: 10000, daysLeft: 182 });
  });

  it('counts as snoozed only until the snooze day arrives', () => {
    const snoozed = record({ dueOdometer: 39000, snoozedUntil: '2026-10-20' });

    expect(assessDue(snoozed, today, windows).snoozed).toBe(true);
    expect(assessDue(snoozed, '2026-10-20', windows).snoozed).toBe(false);
  });
});

describe('compareByUrgency', () => {
  it('orders by status, then by what is closest', () => {
    const today = '2026-10-15';
    const dues = [
      assessDue(record({ id: 'far', dueOdometer: 60000 }), today, windows),
      assessDue(record({ id: 'soon', dueOdometer: 40100 }), today, windows),
      assessDue(record({ id: 'late', dueDate: '2026-09-01' }), today, windows),
      assessDue(record({ id: 'sooner', dueDate: '2026-10-16' }), today, windows),
    ];

    expect(dues.sort(compareByUrgency).map((due) => due.id)).toEqual([
      'late',
      'sooner',
      'soon',
      'far',
    ]);
  });
});
