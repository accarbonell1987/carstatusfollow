import type { CalendarDate } from './maintenance.js';
import { roundMoney, type ServiceOrderStatus } from './service-order.js';

/**
 * A long repair split into stages, each with its own service order. Nothing about progress is
 * stored: the stage follows its order and the repair follows its stages, so the board stays
 * the one place where work moves.
 */

export type RepairJobStatus = 'active' | 'on_hold' | 'finished' | 'cancelled';

export type RepairStageState = 'pending' | 'in_progress' | 'waiting_parts' | 'done' | 'skipped';

/** The order behind a stage, with what was charged split into labor and parts. */
export interface RepairStageOrder {
  id: string;
  number: number;
  status: ServiceOrderStatus;
  total: number;
  laborTotal: number;
  partsTotal: number;
  openedAt: Date;
  finishedAt: Date | null;
}

/** A stage as stored, with its order joined. */
export interface RepairStageRecord {
  id: string;
  position: number;
  title: string;
  customerNote: string | null;
  isExternal: boolean;
  estimatedAmount: number | null;
  estimatedEndDate: CalendarDate | null;
  isSkipped: boolean;
  order: RepairStageOrder | null;
}

/** A repair as stored, with its vehicle, customer and stages in position order. */
export interface RepairJobRecord {
  id: string;
  number: number;
  vehicle: { id: string; make: string; model: string; plate: string | null };
  customer: { id: string; name: string; phone: string | null };
  title: string;
  summary: string | null;
  estimatedEndDate: CalendarDate | null;
  areCostsVisible: boolean;
  holdReason: string | null;
  cancelledAt: Date | null;
  startedAt: Date;
  createdAt: Date;
  updatedAt: Date;
  stages: RepairStageRecord[];
}

export interface RepairStage extends RepairStageRecord {
  state: RepairStageState;
}

export interface RepairProgress {
  done: number;
  /** Skipped stages do not count: the repair is complete without them. */
  total: number;
  percent: number;
}

export interface RepairCosts {
  estimated: number;
  spent: number;
  labor: number;
  parts: number;
}

export interface RepairJob extends Omit<RepairJobRecord, 'stages'> {
  status: RepairJobStatus;
  stages: RepairStage[];
  /** The first stage still ahead; null when every stage is done or skipped. */
  currentStageId: string | null;
  progress: RepairProgress;
  costs: RepairCosts;
  /** When the last stage closed, once the repair is finished. */
  finishedAt: Date | null;
}

export interface RepairJobQuery {
  /** `open` is active or on hold: what is still in the shop. */
  status?: RepairJobStatus | 'open' | undefined;
  vehicleId?: string | undefined;
  /** Finds the repair an order belongs to. */
  serviceOrderId?: string | undefined;
}

/** What a stage carries when it is written. */
export interface RepairStageInput {
  title: string;
  customerNote: string | null;
  isExternal: boolean;
  estimatedAmount: number | null;
  estimatedEndDate: CalendarDate | null;
}

export interface RepairStageChanges extends Partial<RepairStageInput> {
  isSkipped?: boolean;
  serviceOrderId?: string | null;
}

export interface NewRepairJob {
  vehicleId: string;
  customerId: string;
  title: string;
  summary: string | null;
  estimatedEndDate: CalendarDate | null;
  areCostsVisible: boolean;
  stages: RepairStageInput[];
}

export interface RepairJobChanges {
  title?: string;
  summary?: string | null;
  estimatedEndDate?: CalendarDate | null;
  areCostsVisible?: boolean;
  holdReason?: string | null;
  cancelledAt?: Date | null;
}

/** Statuses of an order that still has work ahead; the rest close the stage. */
export const OPEN_ORDER_STATUSES = [
  'received',
  'in_progress',
  'waiting_parts',
] as const satisfies readonly ServiceOrderStatus[];

/** A cancelled order means the stage was not needed after all. */
export const DONE_ORDER_STATUSES = [
  'finished',
  'delivered',
] as const satisfies readonly ServiceOrderStatus[];

export const MAX_REPAIR_STAGES = 30;

export function stageStateOf({ isSkipped, order }: RepairStageRecord): RepairStageState {
  if (isSkipped || order?.status === 'cancelled') {
    return 'skipped';
  }
  if (!order) {
    return 'pending';
  }
  if (order.status === 'finished' || order.status === 'delivered') {
    return 'done';
  }
  if (order.status === 'waiting_parts') {
    return 'waiting_parts';
  }
  return order.status === 'in_progress' ? 'in_progress' : 'pending';
}

export function isStageClosed(state: RepairStageState): boolean {
  return state === 'done' || state === 'skipped';
}

export function progressOf(stages: readonly RepairStage[]): RepairProgress {
  const counted = stages.filter((stage) => stage.state !== 'skipped');
  const done = counted.filter((stage) => stage.state === 'done').length;
  const total = counted.length;
  return { done, total, percent: total === 0 ? 0 : Math.round((done / total) * 100) };
}

/** Estimates leave skipped stages out; what was spent counts every order not cancelled. */
export function costsOf(stages: readonly RepairStage[]): RepairCosts {
  const costs = { estimated: 0, spent: 0, labor: 0, parts: 0 };
  stages.forEach((stage) => {
    if (stage.state !== 'skipped') {
      costs.estimated += stage.estimatedAmount ?? 0;
    }
    if (stage.order && stage.order.status !== 'cancelled') {
      costs.spent += stage.order.total;
      costs.labor += stage.order.laborTotal;
      costs.parts += stage.order.partsTotal;
    }
  });
  return {
    estimated: roundMoney(costs.estimated),
    spent: roundMoney(costs.spent),
    labor: roundMoney(costs.labor),
    parts: roundMoney(costs.parts),
  };
}

/**
 * Cancelled wins, then finished (every stage closed), then the shop's pause. A repair with no
 * stages left is active: there is still something to plan.
 */
export function repairStatusOf(
  { cancelledAt, holdReason }: Pick<RepairJobRecord, 'cancelledAt' | 'holdReason'>,
  stages: readonly RepairStage[]
): RepairJobStatus {
  if (cancelledAt) {
    return 'cancelled';
  }
  if (stages.length > 0 && stages.every((stage) => isStageClosed(stage.state))) {
    return 'finished';
  }
  return holdReason ? 'on_hold' : 'active';
}

/** Adds what is derived from the stages: their states, the repair status, progress, costs. */
export function describeRepairJob(record: RepairJobRecord): RepairJob {
  const stages = record.stages.map((stage) => ({ ...stage, state: stageStateOf(stage) }));
  const status = repairStatusOf(record, stages);
  const closingDates = stages.flatMap((stage) =>
    stage.order?.finishedAt ? [stage.order.finishedAt.getTime()] : []
  );
  return {
    ...record,
    stages,
    status,
    currentStageId: stages.find((stage) => !isStageClosed(stage.state))?.id ?? null,
    progress: progressOf(stages),
    costs: costsOf(stages),
    finishedAt:
      status === 'finished' && closingDates.length > 0 ? new Date(Math.max(...closingDates)) : null,
  };
}

export function matchesRepairStatus(
  status: RepairJobStatus,
  wanted: NonNullable<RepairJobQuery['status']>
): boolean {
  return wanted === 'open' ? status === 'active' || status === 'on_hold' : status === wanted;
}
