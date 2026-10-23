import type { PortalOrder, PortalRepair, PortalUpcomingService } from './portal.types';

/** One past visit in the customer's history: a finished order, or a repair that ended. */
export type PortalVisit =
  | { key: string; kind: 'order'; date: string; km: number | null; order: PortalOrder }
  | { key: string; kind: 'repair'; date: string; km: null; repair: PortalRepair };

/** How many visits the history shows before "Ver todas". */
export const VISITS_SHOWN = 5;

/** What the vehicle went through before: past orders and finished repairs, newest first. */
export function toPortalVisits(orders: PortalOrder[], repairs: PortalRepair[]): PortalVisit[] {
  const visits: PortalVisit[] = [
    ...orders.map((order) => ({
      key: `order:${order.id}`,
      kind: 'order' as const,
      date: order.deliveredAt ?? order.finishedAt ?? order.openedAt,
      km: order.odometerIn,
      order,
    })),
    ...repairs.map((repair) => ({
      key: `repair:${repair.id}`,
      kind: 'repair' as const,
      date: repair.finishedAt ?? repair.startedAt,
      km: null,
      repair,
    })),
  ];
  return visits.sort((a, b) => b.date.localeCompare(a.date));
}

/** The visit's headline: "Orden #42" or the repair's own title. */
export function describePortalVisit(visit: PortalVisit): string {
  return visit.kind === 'order' ? `Orden #${String(visit.order.number)}` : visit.repair.title;
}

/** One line under it: the first things done, or why the vehicle came in. */
export function describePortalVisitDetail(visit: PortalVisit): string | null {
  if (visit.kind === 'repair') {
    return `Reparación en ${String(visit.repair.stages.length)} etapas`;
  }
  const { items, complaint } = visit.order;
  if (items.length > 0) {
    const names = items.slice(0, 2).map((item) => item.description);
    const more = items.length - names.length;
    return more > 0 ? `${names.join(', ')} y ${String(more)} más` : names.join(', ');
  }
  return complaint;
}

export interface PortalKmMark {
  key: string;
  km: number;
  percent: number;
}

/** The visits laid along the odometer, today's reading and the next service due by km. */
export interface PortalKmRuler {
  from: number;
  to: number;
  marks: PortalKmMark[];
  today: { km: number; percent: number } | null;
  next: { km: number; label: string; percent: number } | null;
}

const KM_STEP = 10_000;

/** Null while no visit has a reading: a ruler with nothing on it says nothing. */
export function buildPortalKmRuler(
  visits: PortalVisit[],
  currentOdometer: number,
  upcoming: PortalUpcomingService[]
): PortalKmRuler | null {
  const read = visits.filter((visit): visit is PortalVisit & { km: number } => visit.km !== null);
  if (read.length === 0) {
    return null;
  }
  const nextDue = upcoming
    .filter(
      (service): service is PortalUpcomingService & { dueOdometer: number } =>
        service.dueOdometer !== null
    )
    .sort((a, b) => a.dueOdometer - b.dueOdometer)[0];
  const kms = read.map((visit) => visit.km);
  const from = Math.floor(Math.min(...kms) / KM_STEP) * KM_STEP;
  const top = Math.max(...kms, currentOdometer, nextDue?.dueOdometer ?? 0);
  const to = Math.max(Math.ceil(top / KM_STEP) * KM_STEP, from + KM_STEP);
  const percentOf = (km: number) => ((km - from) / (to - from)) * 100;

  return {
    from,
    to,
    marks: read.map((visit) => ({ key: visit.key, km: visit.km, percent: percentOf(visit.km) })),
    today:
      currentOdometer > 0 ? { km: currentOdometer, percent: percentOf(currentOdometer) } : null,
    next: nextDue
      ? {
          km: nextDue.dueOdometer,
          label: nextDue.serviceType.name,
          percent: percentOf(nextDue.dueOdometer),
        }
      : null,
  };
}
