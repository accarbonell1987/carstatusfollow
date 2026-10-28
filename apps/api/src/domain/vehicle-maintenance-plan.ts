import {
  compareByUrgency,
  ruleFor,
  scopeOf,
  type CalendarDate,
  type MaintenanceDue,
  type MaintenanceRule,
  type MaintenanceRuleScope,
} from './maintenance.js';
import type { VehicleType } from './vehicle.js';

/** When a service was last done, as the shop tells it. The odometer may be unknown. */
export interface LastDone {
  on: CalendarDate;
  odometer: number | null;
}

/** One service the vehicle follows: the rule that governs it and its reminder, if any. */
export interface VehiclePlanItem {
  serviceType: { id: string; name: string };
  /** null for a reminder whose rule no longer applies, kept so the shop can drop it. */
  rule: {
    id: string;
    scope: MaintenanceRuleScope;
    vehicleType: VehicleType | null;
    everyDistance: number | null;
    everyMonths: number | null;
  } | null;
  /** null until an order with the service finishes or the shop says when it was last done. */
  due: MaintenanceDue | null;
}

/** Everything maintenance knows about one vehicle. */
export interface VehiclePlan {
  /** Reminders first, most urgent first; services without one after, by name. */
  items: VehiclePlanItem[];
  /** Services the shop took off this vehicle, so they can be put back. */
  excluded: { serviceType: { id: string; name: string }; ruleId: string }[];
}

/**
 * Joins the rules that may apply to a vehicle with its reminders. `rules` are the shop-wide
 * ones plus the vehicle's own; `dues` are the vehicle's, already assessed against today.
 */
export function buildVehiclePlan(
  vehicle: { id: string; type: VehicleType },
  rules: readonly MaintenanceRule[],
  dues: readonly MaintenanceDue[]
): VehiclePlan {
  const serviceTypes = new Map<string, { id: string; name: string }>();
  for (const { serviceType } of [...rules, ...dues]) {
    serviceTypes.set(serviceType.id, serviceType);
  }

  const items: VehiclePlanItem[] = [];
  const excluded: VehiclePlan['excluded'] = [];
  for (const serviceType of serviceTypes.values()) {
    const candidates = rules.filter((rule) => rule.serviceType.id === serviceType.id);
    const rule = ruleFor(candidates, vehicle);
    const due = dues.find((each) => each.serviceType.id === serviceType.id) ?? null;
    const own = candidates.find((candidate) => candidate.vehicleId === vehicle.id);
    if (own && !own.active) {
      excluded.push({ serviceType, ruleId: own.id });
    }
    if (!rule && !due) {
      continue;
    }
    items.push({
      serviceType,
      rule: rule
        ? {
            id: rule.id,
            scope: scopeOf(rule),
            vehicleType: rule.vehicleType,
            everyDistance: rule.everyDistance,
            everyMonths: rule.everyMonths,
          }
        : null,
      due,
    });
  }

  items.sort((first, second) => {
    if (first.due && second.due) {
      return compareByUrgency(first.due, second.due);
    }
    if (first.due || second.due) {
      return first.due ? -1 : 1;
    }
    return first.serviceType.name.localeCompare(second.serviceType.name);
  });
  excluded.sort((first, second) => first.serviceType.name.localeCompare(second.serviceType.name));
  return { items, excluded };
}
