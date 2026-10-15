import type {
  MaintenanceDue,
  MaintenanceRule,
  MaintenanceRuleCreate,
  VehicleType,
} from '@/types/entities';

export type {
  MaintenanceDue,
  MaintenanceDueStatus,
  MaintenanceDueView,
  MaintenanceRule,
  MaintenanceRuleCreate,
  MaintenanceSettings,
  ServiceType,
  VehicleType,
} from '@/types/entities';

const numberFormat = new Intl.NumberFormat('es-AR');

/** What the plan form edits: plain strings, so every input stays controlled. */
export interface RuleFormData {
  serviceTypeId: string;
  /** "all": the plan applies to every vehicle type without one of its own. */
  vehicleType: VehicleType | 'all';
  everyDistance: string;
  everyMonths: string;
  active: boolean;
}

export function toRuleFormData(rule: MaintenanceRule): RuleFormData {
  return {
    serviceTypeId: rule.serviceType.id,
    vehicleType: rule.vehicleType ?? 'all',
    everyDistance: rule.everyDistance === null ? '' : String(rule.everyDistance),
    everyMonths: rule.everyMonths === null ? '' : String(rule.everyMonths),
    active: rule.active,
  };
}

/** "10.000" and "10000" are the same distance; anything else that is not a whole number is blank. */
export function parseWholeNumber(value: string): number | null {
  const digits = value.replace(/[.\s]/g, '');
  if (!/^\d+$/.test(digits)) {
    return null;
  }
  const parsed = Number(digits);
  return parsed > 0 ? parsed : null;
}

export function toRuleCreate(form: RuleFormData): MaintenanceRuleCreate {
  return {
    serviceTypeId: form.serviceTypeId,
    vehicleType: form.vehicleType === 'all' ? null : form.vehicleType,
    everyDistance: parseWholeNumber(form.everyDistance),
    everyMonths: parseWholeNumber(form.everyMonths),
    active: form.active,
  };
}

/** A service and at least one interval; each interval, when typed, must be a whole number. */
export function isRuleFormComplete(form: RuleFormData): boolean {
  const distance = parseWholeNumber(form.everyDistance);
  const months = parseWholeNumber(form.everyMonths);
  const isValidOrBlank = (value: string, parsed: number | null) =>
    value.trim() === '' || parsed !== null;
  return (
    form.serviceTypeId !== '' &&
    (distance !== null || months !== null) &&
    isValidOrBlank(form.everyDistance, distance) &&
    isValidOrBlank(form.everyMonths, months)
  );
}

/** "Cada 10.000 km o 6 meses, lo que llegue primero". */
export function describeInterval(
  rule: Pick<MaintenanceRule, 'everyDistance' | 'everyMonths'>,
  distanceUnit = 'km'
): string {
  const parts: string[] = [];
  if (rule.everyDistance !== null) {
    parts.push(`${numberFormat.format(rule.everyDistance)} ${distanceUnit}`);
  }
  if (rule.everyMonths !== null) {
    parts.push(rule.everyMonths === 1 ? '1 mes' : `${String(rule.everyMonths)} meses`);
  }
  return `Cada ${parts.join(' o ')}`;
}

/** "2027-04-15" → "15/04/2027". */
export function formatCalendarDate(date: string): string {
  const [year, month, day] = date.split('-');
  return `${day ?? ''}/${month ?? ''}/${year ?? ''}`;
}

/** The day `days` after `from`, both "YYYY-MM-DD". */
export function addDays(from: string, days: number): string {
  const date = new Date(`${from}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Today on this device's calendar, "YYYY-MM-DD". */
export function localToday(now: Date): string {
  return new Intl.DateTimeFormat('en-CA').format(now);
}

/**
 * Where a reminder stands, in words: how far the odometer and the calendar are from the
 * next service. "Faltan 300 km · Vence en 5 días".
 */
export function describeDue(
  due: Pick<MaintenanceDue, 'distanceLeft' | 'daysLeft' | 'dueDate'>,
  distanceUnit: string
): string {
  const parts: string[] = [];
  if (due.distanceLeft !== null) {
    const distance = `${numberFormat.format(Math.abs(due.distanceLeft))} ${distanceUnit}`;
    parts.push(due.distanceLeft <= 0 ? `Pasado por ${distance}` : `Faltan ${distance}`);
  }
  if (due.daysLeft !== null && due.dueDate !== null) {
    parts.push(describeDays(due.daysLeft, due.dueDate));
  }
  return parts.join(' · ');
}

function describeDays(daysLeft: number, dueDate: string): string {
  if (daysLeft < -1) {
    return `Venció hace ${String(-daysLeft)} días`;
  }
  if (daysLeft === -1) {
    return 'Venció ayer';
  }
  if (daysLeft === 0) {
    return 'Vence hoy';
  }
  if (daysLeft === 1) {
    return 'Vence mañana';
  }
  if (daysLeft <= 60) {
    return `Vence en ${String(daysLeft)} días`;
  }
  return `Vence el ${formatCalendarDate(dueDate)}`;
}

export function describeDueVehicle(vehicle: MaintenanceDue['vehicle']): string {
  const name = `${vehicle.make} ${vehicle.model}`;
  return vehicle.plate ? `${name} · ${vehicle.plate}` : name;
}

/**
 * The reminder the shop sends the customer, ready for WhatsApp. It names both targets so
 * the customer knows why now.
 */
export function describeDueForCustomer(
  due: MaintenanceDue,
  shopName: string,
  distanceUnit: string
): string {
  const { vehicle } = due;
  const name = vehicle.plate
    ? `${vehicle.make} ${vehicle.model} patente ${vehicle.plate}`
    : `${vehicle.make} ${vehicle.model}`;
  const urgency = { overdue: ' y ya está vencido', due: ' pronto', upcoming: '' }[due.status];
  const targets = [
    due.dueOdometer === null
      ? null
      : `a los ${numberFormat.format(due.dueOdometer)} ${distanceUnit}`,
    due.dueDate === null ? null : `el ${formatCalendarDate(due.dueDate)}`,
  ].filter((target): target is string => target !== null);
  const when =
    targets.length === 2
      ? ` (${targets.join(' o ')}, lo que llegue primero)`
      : targets.length === 1
        ? ` (${targets[0] ?? ''})`
        : '';
  return `Hola ${due.customer.name}, te escribimos de ${shopName}. A tu ${name} le toca ${due.serviceType.name.toLowerCase()}${urgency}${when}. ¿Querés que te reservemos un turno?`;
}
