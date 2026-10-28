import type { UsageUnit, VehicleType } from './vehicle.js';

/** A day on the shop's calendar, "2026-10-15". Due dates have no time of day. */
export type CalendarDate = string;

/** "Every X km or Y months" for a service type; at least one of the two is set. */
export interface MaintenanceRule {
  id: string;
  serviceType: { id: string; name: string };
  /** null: applies to every vehicle type without a rule of its own. */
  vehicleType: VehicleType | null;
  /** Set on a rule of one vehicle only; its vehicle type is then null. */
  vehicleId: string | null;
  everyDistance: number | null;
  everyMonths: number | null;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface MaintenanceRuleInput {
  serviceTypeId: string;
  vehicleType: VehicleType | null;
  vehicleId: string | null;
  everyDistance: number | null;
  everyMonths: number | null;
  active: boolean;
}

export type MaintenanceDueStatus = 'overdue' | 'due' | 'upcoming';

/** Which reminders a list shows: the call list, the ones further away, or the postponed. */
export type MaintenanceDueView = 'attention' | 'upcoming' | 'snoozed' | 'all';

/** A stored reminder, with what the call list needs to reach the customer. */
export interface MaintenanceDueRecord {
  id: string;
  vehicle: {
    id: string;
    make: string;
    model: string;
    plate: string | null;
    usageUnit: UsageUnit;
    currentOdometer: number;
  };
  customer: { id: string; name: string; phone: string | null; notifyOptIn: boolean };
  serviceType: { id: string; name: string };
  ruleId: string | null;
  /** null when the service was put on the vehicle without knowing when it was last done. */
  lastDoneAt: Date | null;
  lastDoneOdometer: number | null;
  dueOdometer: number | null;
  dueDate: CalendarDate | null;
  snoozedUntil: CalendarDate | null;
}

/** A reminder as the API returns it: the record plus where it stands today. */
export interface MaintenanceDue extends MaintenanceDueRecord {
  status: MaintenanceDueStatus;
  /** Negative once passed. null when the reminder has no such target. */
  distanceLeft: number | null;
  daysLeft: number | null;
  snoozed: boolean;
}

export interface MaintenanceDueInput {
  vehicleId: string;
  serviceTypeId: string;
  ruleId: string;
  lastDoneAt: Date | null;
  lastDoneOdometer: number | null;
  dueOdometer: number | null;
  dueDate: CalendarDate | null;
}

/** How close a reminder must be to count as due. Configured per shop. */
export interface ReminderWindows {
  reminderDistanceWindow: number;
  reminderDaysWindow: number;
}

export interface MaintenanceSettings extends ReminderWindows {
  timezone: string;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** The calendar day an instant falls on in the shop's timezone. */
export function calendarDateIn(instant: Date, timezone: string): CalendarDate {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(instant);
}

/** Adds calendar months; the 31st of a shorter month lands on its last day. */
export function addMonths(date: CalendarDate, months: number): CalendarDate {
  const [year, month, day] = date.split('-').map(Number) as [number, number, number];
  const target = new Date(Date.UTC(year, month - 1 + months, 1));
  const lastDay = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)
  ).getUTCDate();
  target.setUTCDate(Math.min(day, lastDay));
  return target.toISOString().slice(0, 10);
}

export function addDays(date: CalendarDate, days: number): CalendarDate {
  return new Date(Date.parse(date) + days * MS_PER_DAY).toISOString().slice(0, 10);
}

export function daysBetween(from: CalendarDate, to: CalendarDate): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / MS_PER_DAY);
}

/** Where a rule that governs a vehicle comes from, most specific first. */
export type MaintenanceRuleScope = 'vehicle' | 'vehicleType' | 'shop';

type RuleChoice = Pick<MaintenanceRuleInput, 'vehicleType' | 'vehicleId' | 'active'>;

export function scopeOf(rule: Pick<MaintenanceRuleInput, 'vehicleType' | 'vehicleId'>) {
  if (rule.vehicleId !== null) {
    return 'vehicle' as const;
  }
  return rule.vehicleType === null ? ('shop' as const) : ('vehicleType' as const);
}

/**
 * The shop's rule for a service on a vehicle: one written for its type wins over the
 * shop-wide one. Inactive rules never apply. Rules of single vehicles are ignored.
 */
export function sharedRuleFor<T extends RuleChoice>(
  rules: readonly T[],
  vehicleType: VehicleType
): T | undefined {
  const active = rules.filter((rule) => rule.active && rule.vehicleId === null);
  return (
    active.find((rule) => rule.vehicleType === vehicleType) ??
    active.find((rule) => rule.vehicleType === null)
  );
}

/**
 * The rule that governs a service for a vehicle. The vehicle's own rule wins over the
 * shop's; an inactive one means the shop took the service off this vehicle, so nothing
 * applies even when the shop has a rule for it.
 */
export function ruleFor<T extends RuleChoice>(
  rules: readonly T[],
  vehicle: { id: string; type: VehicleType }
): T | undefined {
  const own = rules.find((rule) => rule.vehicleId === vehicle.id);
  if (own) {
    return own.active ? own : undefined;
  }
  return sharedRuleFor(rules, vehicle.type);
}

/** Where the next service falls after one done at `doneOn` with the odometer at `odometer`. */
export function nextDueOf(
  rule: Pick<MaintenanceRuleInput, 'everyDistance' | 'everyMonths'>,
  doneOn: CalendarDate,
  odometer: number | null
): { dueOdometer: number | null; dueDate: CalendarDate | null } {
  return {
    dueOdometer:
      rule.everyDistance !== null && odometer !== null ? odometer + rule.everyDistance : null,
    dueDate: rule.everyMonths !== null ? addMonths(doneOn, rule.everyMonths) : null,
  };
}

/**
 * Whichever comes first, distance or date: past either target is overdue, closer than the
 * shop's window is due, anything else is upcoming.
 */
export function assessDue(
  record: MaintenanceDueRecord,
  today: CalendarDate,
  { reminderDistanceWindow, reminderDaysWindow }: ReminderWindows
): MaintenanceDue {
  const distanceLeft =
    record.dueOdometer === null ? null : record.dueOdometer - record.vehicle.currentOdometer;
  const daysLeft = record.dueDate === null ? null : daysBetween(today, record.dueDate);
  let status: MaintenanceDueStatus = 'upcoming';
  if ((distanceLeft !== null && distanceLeft <= 0) || (daysLeft !== null && daysLeft < 0)) {
    status = 'overdue';
  } else if (
    (distanceLeft !== null && distanceLeft < reminderDistanceWindow) ||
    (daysLeft !== null && daysLeft < reminderDaysWindow)
  ) {
    status = 'due';
  }
  const snoozed = record.snoozedUntil !== null && record.snoozedUntil > today;
  return { ...record, status, distanceLeft, daysLeft, snoozed };
}

const statusOrder: Record<MaintenanceDueStatus, number> = { overdue: 0, due: 1, upcoming: 2 };

export function isInView(due: MaintenanceDue, view: MaintenanceDueView): boolean {
  switch (view) {
    case 'attention':
      return !due.snoozed && due.status !== 'upcoming';
    case 'upcoming':
      return !due.snoozed && due.status === 'upcoming';
    case 'snoozed':
      return due.snoozed;
    case 'all':
      return true;
  }
}

/** Most urgent first: by status, then by how little distance or time is left. */
export function compareByUrgency(first: MaintenanceDue, second: MaintenanceDue): number {
  return (
    statusOrder[first.status] - statusOrder[second.status] ||
    // Two reminders without any target subtract to NaN; they tie.
    urgencyOf(first) - urgencyOf(second) ||
    0
  );
}

/**
 * One number for "how soon", so distance and days can be ordered together. A day counts
 * like 30 km, about what a car in daily use covers.
 */
function urgencyOf({ distanceLeft, daysLeft }: MaintenanceDue): number {
  const fromDistance = distanceLeft ?? Number.POSITIVE_INFINITY;
  const fromDays = daysLeft === null ? Number.POSITIVE_INFINITY : daysLeft * 30;
  return Math.min(fromDistance, fromDays);
}
