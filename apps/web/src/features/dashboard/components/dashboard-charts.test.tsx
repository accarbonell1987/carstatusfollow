import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { DashboardCharts } from './dashboard-charts';
import { formatDayLabel, formatWeekLabel } from './dashboard-display';

import type { DashboardStats, DashboardSummary } from '@/types/dashboard';

// The shared badge is compiled with Next's JSX transform; Vitest's node renderer needs a JSX-safe stand-in.
vi.mock('@/shared/components', async () => {
  const { createElement } = await import('react');
  return {
    StatusBadge: ({ tone, children }: { tone: string; children: React.ReactNode }) =>
      createElement('span', { 'data-tone': tone }, children),
  };
});

const counts: DashboardSummary['counts'] = {
  openOrders: 5,
  inProgressOrders: 2,
  waitingPartsOrders: 1,
  readyForDeliveryOrders: 3,
  todayAppointments: 0,
  pendingRequests: 0,
};
const stats: DashboardStats = {
  weeks: [{ weekStart: '2026-08-24', opened: 4, delivered: 2, revenue: null }],
  workload: [{ bucket: '0-2', inProgress: 2, waitingParts: 0 }],
  agenda: null,
  maintenance: null,
  mix: null,
};

describe('dashboard charts', () => {
  it('labels weeks and days in the shop calendar, never the viewer zone', () => {
    expect(formatWeekLabel('2026-08-24')).toBe('24 ago');
    expect(formatDayLabel('2026-10-16')).toBe('vie 16');
  });

  it('shows only the blocks the API returned for the role', () => {
    const withoutAgenda = renderToStaticMarkup(
      <DashboardCharts stats={stats} counts={counts} currency="PYG" />
    );
    expect(withoutAgenda).toContain('Estado de las órdenes');
    expect(withoutAgenda).toContain('Carga de trabajo');
    expect(withoutAgenda).toContain('Órdenes por semana');
    expect(withoutAgenda).not.toContain('Facturación');
    expect(withoutAgenda).not.toContain('Turnos de la semana');
    expect(withoutAgenda).not.toContain('Mantenimientos');

    const owner = renderToStaticMarkup(
      <DashboardCharts
        stats={{
          ...stats,
          weeks: [{ weekStart: '2026-08-24', opened: 4, delivered: 2, revenue: 150000 }],
          agenda: [{ date: '2026-10-16', morning: 1, afternoon: 2 }],
          maintenance: { overdue: 3, due: 1, upcoming: 7 },
          mix: { labor: 70, parts: 30 },
        }}
        counts={counts}
        currency="PYG"
      />
    );
    expect(owner).toContain('Facturación por semana');
    expect(owner).toContain('Mano de obra y repuestos');
    expect(owner).toContain('Turnos de la semana');
    expect(owner).toContain('data-tone="danger"');
    expect(owner).toContain('>3<');
  });
});
