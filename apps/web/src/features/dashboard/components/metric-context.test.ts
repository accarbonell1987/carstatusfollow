import { describe, expect, it } from 'vitest';

import { describeMetricContexts } from './metric-context';

import type { DashboardSummary } from '@/types/dashboard';

const summary: DashboardSummary = {
  generatedAt: '2026-05-12T12:00:00.000Z',
  today: '2026-05-12',
  timezone: 'America/Asuncion',
  stats: {
    weeks: [],
    workload: [
      { bucket: '0-2', inProgress: 2, waitingParts: 0 },
      { bucket: '8-14', inProgress: 0, waitingParts: 1 },
    ],
    agenda: null,
    maintenance: null,
    mix: null,
  },
  counts: {
    openOrders: 4,
    inProgressOrders: 2,
    waitingPartsOrders: 1,
    readyForDeliveryOrders: 0,
    todayAppointments: 2,
    pendingRequests: 1,
  },
  attention: [],
  appointments: [
    {
      id: 'a1',
      scheduledAt: '2026-05-12T11:00:00.000Z',
      vehicle: { id: 'v', make: 'Toyota', model: 'Hilux', plate: null },
      customer: { id: 'c', name: 'Rosa' },
      reason: null,
      serviceTypeName: null,
    },
    {
      id: 'a2',
      scheduledAt: '2026-05-12T17:30:00.000Z',
      vehicle: { id: 'v', make: 'Toyota', model: 'Hilux', plate: null },
      customer: { id: 'c', name: 'Rosa' },
      reason: null,
      serviceTypeName: null,
    },
  ],
  repairs: [],
};

describe('describeMetricContexts', () => {
  it('reads each count against what the summary already knows', () => {
    const contexts = describeMetricContexts(summary);

    expect(contexts['open-orders']).toEqual({ text: '1 sin empezar', isWarning: false });
    expect(contexts.working).toEqual({ text: 'todas de esta semana', isWarning: false });
    expect(contexts.waiting).toEqual({ text: '1 hace más de 7 días', isWarning: true });
    expect(contexts.ready.text).toBe('nada por entregar');
    expect(contexts['today-appointments'].text).toBe('el próximo a las 14:30');
    expect(contexts['pending-requests']).toEqual({
      text: 'respondelos en Turnos',
      isWarning: true,
    });
  });

  it('says when the day has nothing left', () => {
    const contexts = describeMetricContexts({
      ...summary,
      generatedAt: '2026-05-12T20:00:00.000Z',
      counts: { ...summary.counts, pendingRequests: 0, waitingPartsOrders: 0 },
    });

    expect(contexts['today-appointments'].text).toBe('ya llegaron todos');
    expect(contexts['pending-requests']).toEqual({ text: 'al día', isWarning: false });
    expect(contexts.waiting.text).toBe('ninguna ahora');
  });
});
