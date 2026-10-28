import { formatCalendarDate, parseWholeNumber, vehicleTypeLabels } from '@/shared';
import type {
  LastDone,
  MaintenanceDue,
  ServiceType,
  VehiclePlan,
  VehiclePlanItem,
  VehicleServiceSave,
} from '@/types/entities';

const numberFormat = new Intl.NumberFormat('es-AR');

/** What the plan dialog does: add a service, change how often, or say when it was last done. */
export type PlanDialogMode = 'add' | 'interval' | 'lastDone';

/** The plan dialog's fields, as typed: plain strings so every input stays controlled. */
export interface PlanServiceFormData {
  serviceTypeId: string;
  everyDistance: string;
  everyMonths: string;
  isLastDoneKnown: boolean;
  /** "YYYY-MM-DD". */
  lastDoneOn: string;
  lastDoneOdometer: string;
}

export function emptyPlanForm(today: string): PlanServiceFormData {
  return {
    serviceTypeId: '',
    everyDistance: '',
    everyMonths: '',
    isLastDoneKnown: true,
    lastDoneOn: today,
    lastDoneOdometer: '',
  };
}

/** The form for one row of the plan: its intervals and, when it has one, its last time. */
export function toPlanForm(item: VehiclePlanItem, today: string): PlanServiceFormData {
  const { rule, due } = item;
  return {
    serviceTypeId: item.serviceType.id,
    everyDistance: rule?.everyDistance == null ? '' : String(rule.everyDistance),
    everyMonths: rule?.everyMonths == null ? '' : String(rule.everyMonths),
    isLastDoneKnown: due?.lastDoneAt !== null,
    lastDoneOn: due?.lastDoneAt?.slice(0, 10) ?? today,
    lastDoneOdometer: due?.lastDoneOdometer == null ? '' : String(due.lastDoneOdometer),
  };
}

/** Where the rule comes from, in the words of the row: "Solo este vehículo". */
export function describeRuleSource(rule: NonNullable<VehiclePlanItem['rule']>): string {
  if (rule.scope === 'vehicle') {
    return 'Solo este vehículo';
  }
  if (rule.scope === 'vehicleType' && rule.vehicleType !== null) {
    return `Plan del taller · ${vehicleTypeLabels[rule.vehicleType]}`;
  }
  return 'Plan del taller';
}

/** "a los 110.000 km o el 12/06/2026"; for an unknown last time, "hoy, para confirmar". */
export function describePlanNext(due: MaintenanceDue, distanceUnit: string): string {
  if (due.lastDoneAt === null) {
    return 'Sin la última vez: confirmalo con el cliente';
  }
  return [
    due.dueOdometer === null
      ? null
      : `a los ${numberFormat.format(due.dueOdometer)} ${distanceUnit}`,
    due.dueDate === null ? null : `el ${formatCalendarDate(due.dueDate)}`,
  ]
    .filter((target) => target !== null)
    .join(' o ');
}

/** The last time as the API takes it; null when the shop does not know. */
export function toLastDone(form: PlanServiceFormData): LastDone {
  if (!form.isLastDoneKnown) {
    return null;
  }
  return { on: form.lastDoneOn, odometer: parseWholeNumber(form.lastDoneOdometer) };
}

/** The body of `PUT …/plan/{serviceTypeId}`. Changing the interval leaves the reminder alone. */
export function toVehicleServiceSave(
  form: PlanServiceFormData,
  mode: Exclude<PlanDialogMode, 'lastDone'>
): VehicleServiceSave {
  return {
    everyDistance: parseWholeNumber(form.everyDistance),
    everyMonths: parseWholeNumber(form.everyMonths),
    lastDone: mode === 'add' ? toLastDone(form) : undefined,
  };
}

function isValidOrBlank(value: string): boolean {
  return value.trim() === '' || parseWholeNumber(value) !== null;
}

/**
 * What each mode needs: a service and an interval to add one, an interval to change it, and a
 * past day when the last time is known. A service that only comes back by distance needs the
 * odometer too.
 */
export function isPlanFormComplete(
  form: PlanServiceFormData,
  mode: PlanDialogMode,
  today: string,
  /** The intervals in force when only the last time changes. */
  rule: VehiclePlanItem['rule'] = null
): boolean {
  const hasIntervals =
    mode === 'lastDone'
      ? rule !== null
      : (parseWholeNumber(form.everyDistance) !== null ||
          parseWholeNumber(form.everyMonths) !== null) &&
        isValidOrBlank(form.everyDistance) &&
        isValidOrBlank(form.everyMonths);
  if (!hasIntervals || (mode === 'add' && form.serviceTypeId === '')) {
    return false;
  }
  if (mode === 'interval' || !form.isLastDoneKnown) {
    return true;
  }
  const onlyByDistance =
    mode === 'lastDone' ? rule?.everyMonths == null : parseWholeNumber(form.everyMonths) === null;
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(form.lastDoneOn) &&
    form.lastDoneOn <= today &&
    isValidOrBlank(form.lastDoneOdometer) &&
    (!onlyByDistance || parseWholeNumber(form.lastDoneOdometer) !== null)
  );
}

/** Catalog services the vehicle does not follow yet, nor had taken off. */
export function servicesToAdd(serviceTypes: ServiceType[], plan: VehiclePlan): ServiceType[] {
  const taken = new Set([
    ...plan.items.map((item) => item.serviceType.id),
    ...plan.excluded.map((excluded) => excluded.serviceType.id),
  ]);
  return serviceTypes.filter((serviceType) => !taken.has(serviceType.id));
}

/** What the side panel shows: the most urgent rows and how many more have no last time. */
export function summarizePlan(
  plan: VehiclePlan,
  shown: number
): { rows: (VehiclePlanItem & { due: MaintenanceDue })[]; withoutData: number } {
  const withDue = plan.items.filter(
    (item): item is VehiclePlanItem & { due: MaintenanceDue } => item.due !== null
  );
  return {
    rows: withDue.slice(0, shown),
    withoutData: plan.items.length - withDue.length,
  };
}
