import { KM_STEP } from './vehicle-history.constants';
import type {
  HistorySort,
  RepairJob,
  TimelineKind,
  TimelineOrder,
  TimelinePeriod,
  VehicleTimeline,
} from './vehicle-history.types';

import type { MaintenanceDue } from '@/types/entities';

const DAY_MS = 24 * 60 * 60 * 1000;

const numberFormat = new Intl.NumberFormat('es-AR');

/**
 * One row of the visit tree: an order on its own, or a long repair with the orders of its
 * stages folded under it. `km` is what the odometer read when it came in, when known.
 */
export type HistoryVisit =
  | { key: string; kind: 'order'; at: string; km: number | null; order: TimelineOrder }
  | {
      key: string;
      kind: 'repair';
      at: string;
      km: number | null;
      repair: RepairJob;
      stageOrders: TimelineOrder[];
    };

/** Only finished work counts toward what the vehicle cost, as in the API's totals. */
function isDone(order: TimelineOrder): boolean {
  return order.status === 'finished' || order.status === 'delivered';
}

function smallest(values: (number | null)[]): number | null {
  const known = values.filter((value): value is number => value !== null);
  return known.length === 0 ? null : Math.min(...known);
}

/**
 * Orders and repairs as visits, newest first, narrowed by kind and period. An order that is a
 * stage of a repair lives under that repair, so the same work is not listed twice.
 */
export function toHistoryVisits(
  timeline: VehicleTimeline,
  kind: TimelineKind,
  period: TimelinePeriod,
  now: Date
): HistoryVisit[] {
  const since = period === 'all' ? null : now.getTime() - Number(period) * DAY_MS;
  const ordersById = new Map(timeline.orders.map((order) => [order.id, order]));
  const repairs = timeline.repairs ?? [];
  const stageOrderIds = new Set(
    repairs.flatMap((repair) => repair.stages.flatMap((stage) => stage.order?.id ?? []))
  );

  const orderVisits: HistoryVisit[] =
    kind === 'repairs'
      ? []
      : timeline.orders
          .filter((order) => !stageOrderIds.has(order.id))
          .map((order) => ({
            key: `order-${order.id}`,
            kind: 'order',
            at: order.openedAt,
            km: order.odometerIn,
            order,
          }));
  const repairVisits: HistoryVisit[] =
    kind === 'orders'
      ? []
      : repairs.map((repair) => {
          const stageOrders = repair.stages.flatMap((stage) => {
            const order = stage.order ? ordersById.get(stage.order.id) : undefined;
            return order ? [order] : [];
          });
          return {
            key: `repair-${repair.id}`,
            kind: 'repair',
            at: repair.startedAt,
            km: smallest(stageOrders.map((order) => order.odometerIn)),
            repair,
            stageOrders,
          };
        });

  return [...orderVisits, ...repairVisits]
    .filter((visit) => since === null || new Date(visit.at).getTime() >= since)
    .sort((a, b) => b.at.localeCompare(a.at));
}

export interface VisitGroup {
  key: string;
  label: string;
  visits: HistoryVisit[];
}

function groupBy(
  visits: HistoryVisit[],
  keyOf: (visit: HistoryVisit) => { key: string; label: string }
): VisitGroup[] {
  const groups = new Map<string, VisitGroup>();
  for (const visit of visits) {
    const { key, label } = keyOf(visit);
    const group = groups.get(key) ?? { key, label, visits: [] };
    group.visits.push(visit);
    groups.set(key, group);
  }
  return [...groups.values()];
}

/** The tree's branches: by year, by stretch of 10.000 km, or repairs apart from orders. */
export function groupVisits(visits: HistoryVisit[], sort: HistorySort): VisitGroup[] {
  if (sort === 'date') {
    return groupBy(visits, (visit) => {
      const year = String(new Date(visit.at).getFullYear());
      return { key: year, label: year };
    });
  }
  if (sort === 'kind') {
    const groups = groupBy(visits, (visit) =>
      visit.kind === 'repair'
        ? { key: 'repair', label: 'Reparaciones por etapas' }
        : { key: 'order', label: 'Órdenes' }
    );
    return groups.sort((a) => (a.key === 'repair' ? -1 : 1));
  }
  // By km: highest stretch first, the visits without a reading at the end.
  const byKm = [...visits].sort((a, b) => (b.km ?? -1) - (a.km ?? -1));
  return groupBy(byKm, (visit) => {
    if (visit.km === null) {
      return { key: 'none', label: 'Sin kilometraje' };
    }
    const from = Math.floor(visit.km / KM_STEP) * KM_STEP;
    return {
      key: String(from),
      label: `${numberFormat.format(from)} – ${numberFormat.format(from + KM_STEP)} km`,
    };
  });
}

export interface VisitSummary {
  visitCount: number;
  spent: number;
  labor: number;
  parts: number;
  /** How many km pass between visits, on average; null with fewer than two readings. */
  everyKm: number | null;
}

/** Totals of the visits shown, so the panel follows the filters. */
export function summarizeVisits(visits: HistoryVisit[]): VisitSummary {
  const orders = visits.flatMap((visit) =>
    visit.kind === 'order' ? [visit.order] : visit.stageOrders
  );
  const done = orders.filter(isDone);
  const itemTotal = (kind: 'labor' | 'part') =>
    done.reduce(
      (sum, order) =>
        sum +
        order.items
          .filter((item) => item.kind === kind)
          .reduce((itemSum, item) => itemSum + item.lineTotal, 0),
      0
    );
  const kms = visits
    .map((visit) => visit.km)
    .filter((km): km is number => km !== null)
    .sort((a, b) => a - b);
  const first = kms[0];
  const last = kms[kms.length - 1];

  return {
    visitCount: visits.length,
    spent: done.reduce((sum, order) => sum + order.total, 0),
    labor: itemTotal('labor'),
    parts: itemTotal('part'),
    everyKm:
      first !== undefined && last !== undefined && kms.length > 1
        ? Math.round((last - first) / (kms.length - 1))
        : null,
  };
}

export interface KmMark {
  key: string;
  kind: HistoryVisit['kind'];
  km: number;
  /** Where along the ruler, 0 to 100. */
  percent: number;
}

export interface KmRuler {
  from: number;
  to: number;
  marks: KmMark[];
  /** The closest service due by km, when the plan has reminders. */
  next: { km: number; label: string; percent: number } | null;
}

/**
 * The visits laid along the odometer, from the round 10.000 below the first reading to the one
 * above the last (or the next service due). Null when no visit has a reading.
 */
export function buildKmRuler(
  visits: HistoryVisit[],
  upcoming: MaintenanceDue[] | null
): KmRuler | null {
  const read = visits.filter((visit): visit is HistoryVisit & { km: number } => visit.km !== null);
  if (read.length === 0) {
    return null;
  }
  const nextDue = (upcoming ?? [])
    .filter((due): due is MaintenanceDue & { dueOdometer: number } => due.dueOdometer !== null)
    .sort((a, b) => a.dueOdometer - b.dueOdometer)[0];
  const kms = read.map((visit) => visit.km);
  const from = Math.floor(Math.min(...kms) / KM_STEP) * KM_STEP;
  const top = Math.max(...kms, nextDue?.dueOdometer ?? 0);
  const to = Math.max(Math.ceil(top / KM_STEP) * KM_STEP, from + KM_STEP);
  const percentOf = (km: number) => ((km - from) / (to - from)) * 100;

  return {
    from,
    to,
    marks: read.map((visit) => ({
      key: visit.key,
      kind: visit.kind,
      km: visit.km,
      percent: percentOf(visit.km),
    })),
    next: nextDue
      ? {
          km: nextDue.dueOdometer,
          label: nextDue.serviceType.name,
          percent: percentOf(nextDue.dueOdometer),
        }
      : null,
  };
}

/** The headline of a visit: "Orden #42 · Frenos" or the repair's own title. */
export function describeVisitTitle(visit: HistoryVisit): string {
  if (visit.kind === 'repair') {
    return `Reparación #${String(visit.repair.number)} · ${visit.repair.title}`;
  }
  const what = visit.order.complaint?.split('\n')[0]?.trim();
  return what
    ? `Orden #${String(visit.order.number)} · ${what}`
    : `Orden #${String(visit.order.number)}`;
}

/**
 * The line under the title: what was found, or what was done when nothing was written; or
 * how far along the repair is.
 */
export function describeVisitDetail(visit: HistoryVisit): string | null {
  if (visit.kind === 'repair') {
    const { done, total } = visit.repair.progress;
    return `${String(done)} de ${String(total)} etapas`;
  }
  const diagnosis = visit.order.diagnosis?.split('\n')[0]?.trim();
  if (diagnosis) {
    return diagnosis;
  }
  const items = visit.order.items.map((item) => item.description);
  return items.length === 0 ? null : items.join(', ');
}
