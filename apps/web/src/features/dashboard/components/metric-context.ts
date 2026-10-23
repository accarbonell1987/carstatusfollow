import { formatShopDate } from './dashboard-display';
import type { KpiSceneName } from './kpi-scene';

import type { DashboardSummary, OrderAgeBucket } from '@/types/dashboard';

/** The line under a count: what it means today, and whether it asks for something. */
export interface MetricContext {
  text: string;
  isWarning: boolean;
}

const OLD_BUCKETS: readonly OrderAgeBucket[] = ['8-14', '15+'];

/**
 * Says something useful about each count from what the summary already has: how many orders
 * have been sitting for over a week, the next appointment, what is waiting for an answer.
 */
export function describeMetricContexts(
  summary: DashboardSummary
): Record<KpiSceneName, MetricContext> {
  const { counts, stats } = summary;
  const oldOf = (key: 'inProgress' | 'waitingParts') =>
    stats.workload
      .filter((row) => OLD_BUCKETS.includes(row.bucket))
      .reduce((sum, row) => sum + row[key], 0);
  const sitting = (count: number, old: number, none: string): MetricContext =>
    count === 0
      ? { text: none, isWarning: false }
      : old > 0
        ? { text: `${String(old)} hace más de 7 días`, isWarning: true }
        : { text: 'todas de esta semana', isWarning: false };

  const received = counts.openOrders - counts.inProgressOrders - counts.waitingPartsOrders;
  const next = summary.appointments.find(
    (appointment) => appointment.scheduledAt > summary.generatedAt
  );

  return {
    'open-orders': {
      text: received > 0 ? `${String(received)} sin empezar` : 'todas empezadas',
      isWarning: false,
    },
    working: sitting(counts.inProgressOrders, oldOf('inProgress'), 'ninguna ahora'),
    waiting: sitting(counts.waitingPartsOrders, oldOf('waitingParts'), 'ninguna ahora'),
    ready: {
      text: counts.readyForDeliveryOrders > 0 ? 'esperan que las retiren' : 'nada por entregar',
      isWarning: false,
    },
    'today-appointments': {
      text: next
        ? `el próximo a las ${formatShopDate(next.scheduledAt, summary.timezone, {
            hour: '2-digit',
            minute: '2-digit',
            hourCycle: 'h23',
          })}`
        : counts.todayAppointments > 0
          ? 'ya llegaron todos'
          : 'sin turnos hoy',
      isWarning: false,
    },
    'pending-requests': {
      text: counts.pendingRequests > 0 ? 'respondelos en Turnos' : 'al día',
      isWarning: counts.pendingRequests > 0,
    },
  };
}
