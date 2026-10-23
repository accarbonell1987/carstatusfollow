import type { RepairJob, RepairStage } from './repair-jobs.types';

import { isStageLate } from '@/shared';

/** The quick filters next to the status: they narrow the page already loaded. */
export interface RepairQuickFilters {
  isLateOnly: boolean;
  isOutsideOnly: boolean;
}

export const NO_QUICK_FILTERS: RepairQuickFilters = { isLateOnly: false, isOutsideOnly: false };

/** The stage the shop is on, or none when every stage is done or skipped. */
export function currentStageOf(job: RepairJob): RepairStage | null {
  return job.stages.find((stage) => stage.id === job.currentStageId) ?? null;
}

/** A repair whose current stage is past its estimated day. */
export function isRepairLate(job: RepairJob, today: string): boolean {
  const stage = currentStageOf(job);
  return stage !== null && isStageLate(stage, today);
}

/** A repair whose current stage happens at another shop, like a machine shop. */
export function isRepairOutside(job: RepairJob): boolean {
  return currentStageOf(job)?.isExternal ?? false;
}

export function matchesQuickFilters(
  job: RepairJob,
  filters: RepairQuickFilters,
  today: string
): boolean {
  return (
    (!filters.isLateOnly || isRepairLate(job, today)) &&
    (!filters.isOutsideOnly || isRepairOutside(job))
  );
}

/** The second line of a row: what the shop is on now, or why it stopped. */
export function describeCurrentStage(job: RepairJob): string {
  if (job.status === 'on_hold' && job.holdReason) {
    return `Pausada: ${job.holdReason}`;
  }
  if (job.status === 'cancelled') {
    return 'Cancelada';
  }
  const stage = currentStageOf(job);
  if (!stage) {
    return 'Todas las etapas listas';
  }
  return `Etapa actual: ${stage.title}${stage.isExternal ? ' · afuera del taller' : ''}`;
}

export function describeProgress(job: RepairJob): string {
  return `${String(job.progress.done)} de ${String(job.progress.total)} ${job.progress.total === 1 ? 'etapa' : 'etapas'}`;
}

export type StageBarState = 'done' | 'current' | 'skipped' | 'upcoming';

/** How a stage reads on the header bar: green when done, the theme colour when it is the one. */
export function stageBarStateOf(stage: RepairStage, currentStageId: string | null): StageBarState {
  if (stage.state === 'done') {
    return 'done';
  }
  if (stage.state === 'skipped') {
    return 'skipped';
  }
  return stage.id === currentStageId ? 'current' : 'upcoming';
}
