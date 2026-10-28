import { describe, expect, it } from 'vitest';

import {
  addDays,
  describeDue,
  describeDueForCustomer,
  describeInterval,
  isRuleFormComplete,
  validateRuleForm,
  validateSnoozeDate,
  validateReminderSettings,
  parseWholeNumber,
  toRuleCreate,
} from './maintenance.types';

describe('describeDue', () => {
  it('says how far both targets are', () => {
    expect(describeDue({ distanceLeft: 300, daysLeft: 5, dueDate: '2026-10-20' }, 'km')).toBe(
      'Faltan 300 km · Vence en 5 días'
    );
  });

  it('says how far past a target is', () => {
    expect(describeDue({ distanceLeft: -1200, daysLeft: -3, dueDate: '2026-10-12' }, 'km')).toBe(
      'Pasado por 1.200 km · Venció hace 3 días'
    );
  });

  it('names the near days and shows far dates', () => {
    expect(describeDue({ distanceLeft: null, daysLeft: 0, dueDate: '2026-10-15' }, 'km')).toBe(
      'Vence hoy'
    );
    expect(describeDue({ distanceLeft: null, daysLeft: -1, dueDate: '2026-10-14' }, 'km')).toBe(
      'Venció ayer'
    );
    expect(describeDue({ distanceLeft: null, daysLeft: 182, dueDate: '2027-04-15' }, 'km')).toBe(
      'Vence el 15/04/2027'
    );
  });

  it('uses the vehicle unit', () => {
    expect(describeDue({ distanceLeft: 50, daysLeft: null, dueDate: null }, 'h')).toBe(
      'Faltan 50 h'
    );
  });
});

describe('plan form', () => {
  const form = {
    serviceTypeId: 'oil',
    vehicleType: 'all' as const,
    everyDistance: '10.000',
    everyMonths: '',
    active: true,
  };

  it('reads distances with thousands separators', () => {
    expect(parseWholeNumber('10.000')).toBe(10000);
    expect(parseWholeNumber('0')).toBeNull();
    expect(parseWholeNumber('10,5')).toBeNull();
  });

  it('needs a service and at least one valid interval', () => {
    expect(isRuleFormComplete(form)).toBe(true);
    expect(isRuleFormComplete({ ...form, everyDistance: '' })).toBe(false);
    expect(isRuleFormComplete({ ...form, everyMonths: 'seis' })).toBe(false);
    expect(isRuleFormComplete({ ...form, serviceTypeId: '' })).toBe(false);
  });

  it('marks only the missing service and both absent intervals', () => {
    expect(validateRuleForm({ ...form, serviceTypeId: '', everyDistance: '' })).toEqual({
      serviceTypeId: 'Completá este campo.',
      everyDistance: 'Completá al menos un intervalo.',
      everyMonths: 'Completá al menos un intervalo.',
    });
  });

  it('accepts a previously valid single interval and checks API limits', () => {
    expect(validateRuleForm(form)).toEqual({});
    expect(validateRuleForm({ ...form, everyDistance: '', everyMonths: '6' })).toEqual({});
    expect(validateRuleForm({ ...form, everyDistance: '1.000.001', everyMonths: '121' })).toEqual({
      everyDistance: 'Máximo 1.000.000 km.',
      everyMonths: 'Máximo 120 meses.',
    });
  });

  it('sends "all vehicle types" as null and blank intervals as null', () => {
    expect(toRuleCreate(form)).toEqual({
      serviceTypeId: 'oil',
      vehicleType: null,
      everyDistance: 10000,
      everyMonths: null,
      active: true,
    });
  });

  it('describes the interval', () => {
    expect(describeInterval({ everyDistance: 10000, everyMonths: 6 })).toBe(
      'Cada 10.000 km o 6 meses'
    );
    expect(describeInterval({ everyDistance: null, everyMonths: 1 })).toBe('Cada 1 mes');
  });
});

describe('maintenance dates and thresholds', () => {
  it('accepts tomorrow and later, not today or blank', () => {
    expect(validateSnoozeDate('2026-10-29', '2026-10-29')).toEqual({});
    expect(validateSnoozeDate('', '2026-10-29')).toEqual({ until: 'Completá este campo.' });
    expect(validateSnoozeDate('2026-10-28', '2026-10-29')).toEqual({
      until: 'Elegí una fecha desde mañana.',
    });
  });

  it('accepts both positive thresholds and marks invalid ones', () => {
    expect(
      validateReminderSettings({ reminderDistanceWindow: '100', reminderDaysWindow: '5' })
    ).toEqual({});
    expect(
      validateReminderSettings({ reminderDistanceWindow: '', reminderDaysWindow: '0' })
    ).toEqual({
      reminderDistanceWindow: 'Completá este campo.',
      reminderDaysWindow: 'Ingresá un número mayor a cero.',
    });
  });
});

describe('addDays', () => {
  it('crosses month ends', () => {
    expect(addDays('2026-10-28', 7)).toBe('2026-11-04');
  });
});

describe('describeDueForCustomer', () => {
  const due = {
    id: 'due-1',
    status: 'overdue' as const,
    vehicle: {
      id: 'vehicle-1',
      make: 'Fiat',
      model: 'Cronos',
      plate: 'AB123CD',
      usageUnit: 'km' as const,
      currentOdometer: 56000,
    },
    customer: { id: 'customer-1', name: 'Ana', phone: '11 5555-0123', notifyOptIn: true },
    serviceType: { id: 'oil', name: 'Cambio de aceite' },
    ruleId: 'rule-1',
    lastDoneAt: '2026-04-15T12:00:00Z',
    lastDoneOdometer: 45200,
    dueOdometer: 55200,
    dueDate: '2026-10-15',
    distanceLeft: -800,
    daysLeft: 0,
    snoozed: false,
    snoozedUntil: null,
  };

  it('names the service, both targets and the urgency', () => {
    expect(describeDueForCustomer(due, 'Taller Norte', 'km')).toBe(
      'Hola Ana, te escribimos de Taller Norte. A tu Fiat Cronos patente AB123CD le toca cambio de aceite y ya está vencido (a los 55.200 km o el 15/10/2026, lo que llegue primero). ¿Querés que te reservemos un turno?'
    );
  });

  it('leaves out a target the reminder does not have', () => {
    expect(
      describeDueForCustomer({ ...due, status: 'due', dueOdometer: null }, 'Taller Norte', 'km')
    ).toContain('le toca cambio de aceite pronto (el 15/10/2026).');
  });
});
