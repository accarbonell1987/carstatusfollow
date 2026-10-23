import { Button } from '@core/ui';
import {
  CalendarDaysIcon,
  CarIcon,
  ClipboardPlusIcon,
  KanbanSquareIcon,
  UserPlusIcon,
} from 'lucide-react';
import Link from 'next/link';
import React from 'react';

import { DashboardAgenda } from './dashboard-agenda';
import { DashboardAttention } from './dashboard-attention';
import { DashboardCharts } from './dashboard-charts';
import { formatShopDate } from './dashboard-display';
import { DashboardMetrics } from './dashboard-metrics';
import { DashboardRepairs } from './dashboard-repairs';
import { describeMetricContexts } from './metric-context';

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
      <DashboardMetrics
        counts={summary.counts}
        contexts={describeMetricContexts(summary)}
        hasAppointments={hasAppointments}
      />
      <DashboardCharts stats={summary.stats} counts={summary.counts} currency={currency} />
      <div className="grid gap-6 lg:grid-cols-2">
        <DashboardAttention attention={summary.attention} timezone={summary.timezone} />
        {hasAppointments ? (
          <DashboardAgenda
            appointments={summary.appointments}
            timezone={summary.timezone}
            canWriteRecords={canWriteRecords}
          />
        ) : null}
      </div>
      {hasRepairs ? <DashboardRepairs repairs={summary.repairs} today={summary.today} /> : null}
      <nav aria-label="Accesos rápidos" className="flex flex-wrap gap-2">
        <Button variant="outline" asChild>
          <Link href={routes.serviceOrderBoard}>
            <KanbanSquareIcon />
            Abrir tablero
          </Link>
        </Button>
        {hasAppointments ? (
          <Button variant="outline" asChild>
            <Link href={routes.appointments}>
              <CalendarDaysIcon />
              Ver turnos
            </Link>
          </Button>
        ) : null}
        {canWriteRecords ? (
          <>
            <Button variant="outline" asChild>
              <Link href={routes.customers}>
                <UserPlusIcon />
                Nuevo cliente
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href={routes.vehicles}>
                <CarIcon />
                Nuevo vehículo
              </Link>
            </Button>
            <Button asChild>
              <Link href={routes.newReception}>
                <ClipboardPlusIcon />
                Nueva recepción
              </Link>
            </Button>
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
