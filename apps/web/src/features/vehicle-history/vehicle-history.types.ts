import { parseOdometer } from '@/shared';
import type { ServiceOrderIntake, VehicleFilters, VehicleType } from '@/types/entities';

export type {
  RepairJob,
  SupplyUse,
  TimelineOrder,
  Vehicle,
  VehicleTimeline,
} from '@/types/entities';

const DAY_MS = 24 * 60 * 60 * 1000;

/** How recent the last visit has to be: any, or within so many days. */
export type LastVisitWindow = 'any' | '30' | '90' | '365';

/** The history search filters as inputs hold them: plain strings keep every input controlled. */
export interface HistoryFiltersForm {
  type: VehicleType | 'all';
  yearMin: string;
  yearMax: string;
  odometerMin: string;
  odometerMax: string;
  lastVisit: LastVisitWindow;
}

export const EMPTY_HISTORY_FILTERS: HistoryFiltersForm = {
  type: 'all',
  yearMin: '',
  yearMax: '',
  odometerMin: '',
  odometerMax: '',
  lastVisit: 'any',
};

/** A number typed in a filter; blank or not a number leaves that side open. */
function toBound(text: string): number | undefined {
  return parseOdometer(text) ?? undefined;
}

export function toVehicleFilters(form: HistoryFiltersForm, now: Date): VehicleFilters {
  const filters: VehicleFilters = {
    type: form.type === 'all' ? undefined : form.type,
    yearMin: toBound(form.yearMin),
    yearMax: toBound(form.yearMax),
    odometerMin: toBound(form.odometerMin),
    odometerMax: toBound(form.odometerMax),
    visitedSince:
      form.lastVisit === 'any'
        ? undefined
        : new Date(now.getTime() - Number(form.lastVisit) * DAY_MS).toISOString(),
  };
  // Left out, not sent as "undefined" in the query string.
  return Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== undefined));
}

/** For the "Filtros (2)" button: how many filters narrow the list. */
export function countActiveFilters(form: HistoryFiltersForm): number {
  return Object.keys(toVehicleFilters(form, new Date())).length;
}

export type TimelineKind = 'all' | 'orders' | 'repairs';

/** How far back the timeline goes, in days. */
export type TimelinePeriod = 'all' | '365' | '730';

/** How the visit tree groups and orders its visits. */
export type HistorySort = 'date' | 'km' | 'kind';

/** Whether the reception record has anything worth showing. */
export function hasIntakeDetails(intake: ServiceOrderIntake | null): intake is ServiceOrderIntake {
  return (
    intake !== null &&
    (intake.fuelLevel !== null ||
      intake.warningLights.length > 0 ||
      intake.priorDamage !== null ||
      intake.belongings !== null ||
      intake.observations !== null)
  );
}
