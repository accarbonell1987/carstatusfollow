import { parseWholeNumber, REQUIRED_MESSAGE, type FieldErrors } from '@/shared';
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

export { describeInterval, parseWholeNumber } from '@/shared';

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

export function toRuleCreate(form: RuleFormData): MaintenanceRuleCreate {
  return {
    serviceTypeId: form.serviceTypeId,
    vehicleType: form.vehicleType === 'all' ? null : form.vehicleType,
    everyDistance: parseWholeNumber(form.everyDistance),
    everyMonths: parseWholeNumber(form.everyMonths),
    active: form.active,
  };
}

/** A service and at least one interval; each typed interval is a positive whole number. */
export function validateRuleForm(form: RuleFormData): FieldErrors<RuleFormData> {
  const errors: FieldErrors<RuleFormData> = {};
  const distance = parseWholeNumber(form.everyDistance);
  const months = parseWholeNumber(form.everyMonths);
  if (!form.serviceTypeId) errors.serviceTypeId = REQUIRED_MESSAGE;
  if (form.everyDistance.trim() && distance === null)
    errors.everyDistance = 'Ingresá un número mayor a cero.';
  if (form.everyMonths.trim() && months === null)
    errors.everyMonths = 'Ingresá un número mayor a cero.';
  if (distance !== null && distance > 1_000_000) errors.everyDistance = 'Máximo 1.000.000 km.';
  if (months !== null && months > 120) errors.everyMonths = 'Máximo 120 meses.';
  if (distance === null && months === null && !errors.everyDistance && !errors.everyMonths) {
    errors.everyDistance = 'Completá al menos un intervalo.';
    errors.everyMonths = 'Completá al menos un intervalo.';
  }
  return errors;
}

export function isRuleFormComplete(form: RuleFormData): boolean {
  return Object.keys(validateRuleForm(form)).length === 0;
}

export function validateSnoozeDate(
  until: string,
  tomorrow: string
): FieldErrors<{ until: string }> {
  return until >= tomorrow
    ? {}
    : { until: until ? 'Elegí una fecha desde mañana.' : REQUIRED_MESSAGE };
}

export interface ReminderSettingsForm {
  reminderDistanceWindow: string;
  reminderDaysWindow: string;
}

export function validateReminderSettings(
  form: ReminderSettingsForm
): FieldErrors<ReminderSettingsForm> {
  const errors: FieldErrors<ReminderSettingsForm> = {};
  for (const key of ['reminderDistanceWindow', 'reminderDaysWindow'] as const) {
    if (parseWholeNumber(form[key]) === null) {
      errors[key] = form[key].trim() ? 'Ingresá un número mayor a cero.' : REQUIRED_MESSAGE;
    }
  }
  return errors;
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
