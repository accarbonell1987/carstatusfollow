import Link from 'next/link';
import React from 'react';

import { DashboardAgenda } from './dashboard-agenda';
import { DashboardAttention } from './dashboard-attention';
import { DashboardCharts } from './dashboard-charts';
import { formatShopDate } from './dashboard-display';
import { DashboardMetrics } from './dashboard-metrics';
import { DashboardRepairs } from './dashboard-repairs';

import { routes } from '@/shared';
import type { DashboardSummary } from '@/types/dashboard';

interface DashboardOverviewProps {
  summary: DashboardSummary;
  canWriteRecords: boolean;
  currency: string;
  /** What the plan includes: without turnos or repairs, their sections stay out. */
  hasAppointments: boolean;
  hasRepairs: boolean;
}

/** Props-only composition of the operational sections and the charts. */
export function DashboardOverview({
  summary,
  canWriteRecords,
  currency,
  hasAppointments,
  hasRepairs,
}: DashboardOverviewProps) {
  return (
    <div className="space-y-8">
      <DashboardMetrics counts={summary.counts} hasAppointments={hasAppointments} />
      <DashboardCharts stats={summary.stats} counts={summary.counts} currency={currency} />
      <div className="grid gap-6 lg:grid-cols-2">
        <DashboardAttention attention={summary.attention} timezone={summary.timezone} />
        {hasAppointments ? (
          <DashboardAgenda appointments={summary.appointments} timezone={summary.timezone} />
        ) : null}
      </div>
      {hasRepairs ? <DashboardRepairs repairs={summary.repairs} today={summary.today} /> : null}
      <nav aria-label="Accesos rápidos" className="flex flex-wrap gap-4 text-sm font-medium">
        <Link href={routes.serviceOrderBoard} className="text-primary underline underline-offset-4">
          Abrir tablero
        </Link>
        {hasAppointments ? (
          <Link href={routes.appointments} className="text-primary underline underline-offset-4">
            Ver turnos
          </Link>
        ) : null}
        {canWriteRecords ? (
          <>
            <Link href={routes.customers} className="text-primary underline underline-offset-4">
              Nuevo cliente (desde Clientes)
            </Link>
            <Link href={routes.vehicles} className="text-primary underline underline-offset-4">
              Nuevo vehículo (desde Vehículos)
            </Link>
            <Link href={routes.serviceOrders} className="text-primary underline underline-offset-4">
              Nueva orden (desde Órdenes)
            </Link>
          </>
        ) : null}
      </nav>
      <p className="text-muted-foreground text-xs">
        Hoy en el taller:{' '}
        {formatShopDate(`${summary.today}T12:00:00Z`, 'UTC', { dateStyle: 'full' })} ·{' '}
        {summary.timezone} · Actualizado:{' '}
        {formatShopDate(summary.generatedAt, summary.timezone, {
          dateStyle: 'short',
          timeStyle: 'short',
        })}
      </p>
    </div>
  );
}
