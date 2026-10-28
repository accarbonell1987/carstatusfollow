import { describe, expect, it } from 'vitest';

import {
  describePlanNext,
  describeRuleSource,
  emptyPlanForm,
  isPlanFormComplete,
  servicesToAdd,
  summarizePlan,
  toLastDone,
  toVehicleServiceSave,
} from './maintenance-plan';

import type { MaintenanceDue, VehiclePlan, VehiclePlanItem } from '@/types/entities';

const TODAY = '2026-10-28';

function due(changes: Partial<MaintenanceDue> = {}): MaintenanceDue {
  return {
    id: 'due-1',
    status: 'upcoming',
    vehicle: {
      id: 'vehicle-1',
      make: 'Dodge',
      model: 'RAM3500',
      plate: 'HB0500',
      usageUnit: 'km',
      currentOdometer: 118000,
    },
    customer: { id: 'customer-1', name: 'Ana', phone: null, notifyOptIn: true },
    serviceType: { id: 'oil', name: 'Aceite' },
    ruleId: 'rule-1',
    lastDoneAt: '2026-09-15T12:00:00.000Z',
    lastDoneOdometer: 118000,
    dueOdometer: 133000,
    dueDate: '2027-03-15',
    distanceLeft: 15000,
    daysLeft: 138,
    snoozed: false,
    snoozedUntil: null,
    ...changes,
  };
}

function item(id: string, withDue: MaintenanceDue | null): VehiclePlanItem {
  return {
    serviceType: { id, name: id },
    rule: {
      id: `rule-${id}`,
      scope: 'shop',
      vehicleType: null,
      everyDistance: 15000,
      everyMonths: 6,
    },
    due: withDue,
  };
}

describe('describeRuleSource', () => {
  it('names where the rule comes from', () => {
    const rule = item('oil', null).rule;

    expect(rule && describeRuleSource({ ...rule, scope: 'vehicle' })).toBe('Solo este vehículo');
    expect(
      rule && describeRuleSource({ ...rule, scope: 'vehicleType', vehicleType: 'truck' })
    ).toBe('Plan del taller · Camión');
    expect(rule && describeRuleSource(rule)).toBe('Plan del taller');
  });
});

describe('describePlanNext', () => {
  it('names both targets', () => {
    expect(describePlanNext(due(), 'km')).toBe('a los 133.000 km o el 15 mar');
  });

  it('asks to confirm an unknown last time', () => {
    expect(describePlanNext(due({ lastDoneAt: null }), 'km')).toMatch(/confirmalo/);
  });
});

describe('isPlanFormComplete', () => {
  const form = { ...emptyPlanForm(TODAY), serviceTypeId: 'oil', everyDistance: '15.000' };

  it('needs the odometer when the service only comes back by distance', () => {
    expect(isPlanFormComplete(form, 'add', TODAY)).toBe(false);
    expect(isPlanFormComplete({ ...form, lastDoneOdometer: '118000' }, 'add', TODAY)).toBe(true);
    expect(isPlanFormComplete({ ...form, isLastDoneKnown: false }, 'add', TODAY)).toBe(true);
  });

  it('refuses a last time after today', () => {
    const later = { ...form, everyMonths: '6', lastDoneOn: '2026-10-29' };

    expect(isPlanFormComplete(later, 'add', TODAY)).toBe(false);
  });

  it('only needs an interval to change it', () => {
    expect(isPlanFormComplete({ ...form, serviceTypeId: '' }, 'interval', TODAY)).toBe(true);
    expect(isPlanFormComplete({ ...form, everyDistance: '' }, 'interval', TODAY)).toBe(false);
  });
});

describe('toVehicleServiceSave', () => {
  const form = { ...emptyPlanForm(TODAY), everyDistance: '15.000', lastDoneOdometer: '118.000' };

  it('sends the last time only when adding', () => {
    expect(toVehicleServiceSave(form, 'add')).toEqual({
      everyDistance: 15000,
      everyMonths: null,
      lastDone: { on: TODAY, odometer: 118000 },
    });
    expect(toVehicleServiceSave(form, 'interval').lastDone).toBeUndefined();
  });

  it('sends null for an unknown last time', () => {
    expect(toLastDone({ ...form, isLastDoneKnown: false })).toBeNull();
  });
});

describe('servicesToAdd', () => {
  it('leaves out what the vehicle follows or had taken off', () => {
    const plan: VehiclePlan = {
      items: [item('oil', null)],
      excluded: [{ serviceType: { id: 'air', name: 'air' }, ruleId: 'rule-air' }],
    };
    const catalog = ['oil', 'air', 'brakes'].map((id) => ({ id, name: id })) as never[];

    expect(
      servicesToAdd(catalog, plan).map((serviceType: { id: string }) => serviceType.id)
    ).toEqual(['brakes']);
  });
});

describe('summarizePlan', () => {
  it('shows the rows with a reminder and counts the rest', () => {
    const plan: VehiclePlan = {
      items: [item('a', due()), item('b', due()), item('c', null)],
      excluded: [],
    };

    const summary = summarizePlan(plan, 1);

    expect(summary.rows.map((row) => row.serviceType.id)).toEqual(['a']);
    expect(summary.withoutData).toBe(1);
  });
});
