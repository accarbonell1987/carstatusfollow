/**
 * Words and small rules about repairs that the shop screens and the customer portal share,
 * so both describe a stage the same way.
 */
import type { RepairJob, RepairJobStatus, RepairStage, RepairStageState } from '@/types/entities';

export const repairStatusLabels: Record<RepairJobStatus, string> = {
  active: 'En curso',
  on_hold: 'Pausada',
  finished: 'Terminada',
  cancelled: 'Cancelada',
};

export const stageStateLabels: Record<RepairStageState, string> = {
  pending: 'Pendiente',
  in_progress: 'En curso',
  waiting_parts: 'Esperando repuestos',
  done: 'Hecha',
  skipped: 'Salteada',
};

const DAY_MS = 24 * 60 * 60 * 1000;

const calendarDateFormat = new Intl.DateTimeFormat('es-AR', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

/** "2026-10-30" → "30 oct". Calendar days carry no time zone, so they are read as UTC. */
export function formatCalendarDate(date: string): string {
  return calendarDateFormat.format(new Date(`${date}T00:00:00Z`));
}

/** Today in the browser's clock, which is assumed to be the shop's. */
export function todayCalendarDate(now: Date): string {
  const offset = now.getTimezoneOffset() * 60 * 1000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

/** Whole days since the repair started; the first day counts as 1. */
export function daysInShop(startedAt: string, until: Date): number {
  return Math.max(1, Math.floor((until.getTime() - new Date(startedAt).getTime()) / DAY_MS) + 1);
}

/**
 * What the stage timeline draws, shared by the shop and the portal: each side says what the
 * stage cost (or is estimated to) and when it closed.
 */
export interface TimelineStage {
  id: string;
  title: string;
  customerNote: string | null;
  isExternal: boolean;
  estimatedEndDate: string | null;
  state: RepairStageState;
  order: { id: string; number: number } | null;
  finishedAt: string | null;
  /** What the order cost, or the estimate while there is none; null to show no amount. */
  amount: { value: number; isEstimate: boolean } | null;
}

/** The shop sees every amount: the order's total once it has one, else the estimate. */
export function toShopTimelineStage<T extends RepairStage>(stage: T): T & TimelineStage {
  const hasOrderTotal = stage.order !== null && stage.order.status !== 'cancelled';
  return {
    ...stage,
    finishedAt: stage.state === 'done' ? (stage.order?.finishedAt ?? null) : null,
    amount: hasOrderTotal
      ? { value: stage.order?.total ?? 0, isEstimate: false }
      : stage.estimatedAmount === null
        ? null
        : { value: stage.estimatedAmount, isEstimate: true },
  };
}

/** A stage still ahead whose estimated day already passed. */
export function isStageLate(
  stage: Pick<RepairStage, 'estimatedEndDate' | 'state'>,
  today: string
): boolean {
  return (
    stage.estimatedEndDate !== null &&
    stage.estimatedEndDate < today &&
    stage.state !== 'done' &&
    stage.state !== 'skipped'
  );
}

export function isStageActive(state: RepairStageState): boolean {
  return state === 'in_progress' || state === 'waiting_parts';
}

/** "Etapa 3 de 5", counting every stage, skipped ones too, as the timeline shows them. */
export function describeStagePosition(job: Pick<RepairJob, 'stages'>, stageId: string): string {
  const index = job.stages.findIndex((stage) => stage.id === stageId);
  return `Etapa ${String(index + 1)} de ${String(job.stages.length)}`;
}

export function describeRepairVehicle(vehicle: RepairJob['vehicle']): string {
  const name = `${vehicle.make} ${vehicle.model}`;
  return vehicle.plate ? `${name} · ${vehicle.plate}` : name;
}

/** Where an order sits inside a repair, as the order page and the board name it. */
export interface RepairStageLink {
  repairJobId: string;
  repairJobNumber: number;
  repairJobTitle: string;
  stageTitle: string;
  /** "Etapa 2 de 5". */
  position: string;
}

/** Each linked order of these repairs, keyed by order id. */
export function toStageLinks(jobs: RepairJob[]): Map<string, RepairStageLink> {
  const links = new Map<string, RepairStageLink>();
  for (const job of jobs) {
    for (const stage of job.stages) {
      if (stage.order) {
        links.set(stage.order.id, {
          repairJobId: job.id,
          repairJobNumber: job.number,
          repairJobTitle: job.title,
          stageTitle: stage.title,
          position: describeStagePosition(job, stage.id),
        });
      }
    }
  }
  return links;
}
