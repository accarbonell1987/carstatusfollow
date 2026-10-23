import type { ServiceOrder, ServiceOrderStatus, ServiceOrderStatusChange } from '@/types/entities';

/** The statuses a stage stands for, in the order work goes through them. */
export type StageStatus = Exclude<ServiceOrderStatus, 'cancelled'>;

export type StageState = 'done' | 'current' | 'skipped' | 'upcoming';

export interface OrderStage {
  status: StageStatus;
  label: string;
  state: StageState;
  /** When the order got there; null when it never did or nobody wrote it down. */
  reachedAt: string | null;
  /** The step right after the current one. */
  isNext: boolean;
}

export interface OrderStages {
  isCancelled: boolean;
  cancelledAt: string | null;
  stages: OrderStage[];
  /** -1 for a cancelled order. */
  currentIndex: number;
}

type StageSource = Pick<ServiceOrder, 'status' | 'openedAt' | 'finishedAt' | 'deliveredAt'>;

const stageOrder: StageStatus[] = [
  'received',
  'in_progress',
  'waiting_parts',
  'finished',
  'delivered',
];

/** "Terminada" on the board reads "Lista para entregar" on the stepper: it says what comes next. */
export const stageLabels: Record<StageStatus, string> = {
  received: 'Recibida',
  in_progress: 'En trabajo',
  waiting_parts: 'Esperando repuestos',
  finished: 'Lista para entregar',
  delivered: 'Entregada',
};

/** Orders from before the history existed only kept these three dates. */
function fallbackDate(order: StageSource, status: StageStatus): string | null {
  if (status === 'received') {
    return order.openedAt;
  }
  if (status === 'finished') {
    return order.finishedAt;
  }
  if (status === 'delivered') {
    return order.deliveredAt;
  }
  return null;
}

/**
 * The five stages with where the order stands. A stage the history shows it never went through
 * (it did not wait for parts) is skipped; without any history only the parts wait can be told
 * apart, since the rest are the normal path. A reopened order shows the stages ahead of it as
 * upcoming again, and its current stage carries the date it got there last.
 */
export function deriveOrderStages(
  order: StageSource,
  history: ServiceOrderStatusChange[]
): OrderStages {
  if (order.status === 'cancelled') {
    const cancelledAt = [...history].reverse().find((entry) => entry.to === 'cancelled')?.at;
    return { isCancelled: true, cancelledAt: cancelledAt ?? null, stages: [], currentIndex: -1 };
  }

  const currentIndex = stageOrder.indexOf(order.status);
  const hasHistory = history.length > 0;

  const stages = stageOrder.map((status, index): OrderStage => {
    const entries = history.filter((entry) => entry.to === status);
    const recorded = index === currentIndex ? entries.at(-1)?.at : entries[0]?.at;
    const reachedAt = index > currentIndex ? null : (recorded ?? fallbackDate(order, status));

    let state: StageState = 'upcoming';
    if (index === currentIndex) {
      state = 'current';
    } else if (index < currentIndex) {
      const isSkipped = reachedAt === null && (hasHistory || status === 'waiting_parts');
      state = isSkipped ? 'skipped' : 'done';
    }
    return {
      status,
      label: stageLabels[status],
      state,
      reachedAt,
      isNext: index === currentIndex + 1,
    };
  });

  return { isCancelled: false, cancelledAt: null, stages, currentIndex };
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Whole days the vehicle has been in the shop, up to its delivery when it already left. */
export function daysInShop(openedAt: string, deliveredAt: string | null, now: Date): number {
  const end = deliveredAt ? new Date(deliveredAt) : now;
  return Math.max(0, Math.floor((end.getTime() - new Date(openedAt).getTime()) / DAY_MS));
}

/** "22 oct · 21:10", in the viewer's time zone unless one is given. */
export function formatStageDate(iso: string, timeZone?: string): string {
  const parts = new Intl.DateTimeFormat('es-AR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    ...(timeZone ? { timeZone } : {}),
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  return `${get('day')} ${get('month').replace('.', '')} · ${get('hour')}:${get('minute')}`;
}

function formatDay(iso: string, timeZone?: string): string {
  return formatStageDate(iso, timeZone).split(' · ')[0] ?? '';
}

type SubtitleSource = Pick<ServiceOrder, 'status' | 'openedAt' | 'deliveredAt'> & {
  vehicle: Pick<ServiceOrder['vehicle'], 'make' | 'model' | 'plate'>;
};

/** "Marca Modelo · PATENTE · 3 días en el taller", or when it left, once it was delivered. */
export function describeOrderSubtitle(order: SubtitleSource, now: Date, timeZone?: string): string {
  const { make, model, plate } = order.vehicle;
  const parts = [`${make} ${model}`];
  if (plate) {
    parts.push(plate);
  }
  if (order.status === 'delivered' && order.deliveredAt) {
    parts.push(`Entregada el ${formatDay(order.deliveredAt, timeZone)}`);
  } else if (order.status !== 'cancelled') {
    const days = daysInShop(order.openedAt, null, now);
    if (days === 0) {
      parts.push('Ingresó hoy');
    } else {
      parts.push(days === 1 ? '1 día en el taller' : `${String(days)} días en el taller`);
    }
  }
  return parts.join(' · ');
}
