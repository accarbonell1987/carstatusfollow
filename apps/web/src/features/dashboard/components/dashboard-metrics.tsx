import { Card, CardContent, CardDescription, CardHeader, cn } from '@core/ui';
import { ArrowUpRightIcon } from 'lucide-react';
import Link from 'next/link';
import React from 'react';

import { KpiScene } from './kpi-scene';
import type { KpiSceneName } from './kpi-scene';
import type { MetricContext } from './metric-context';

import { routes } from '@/shared';
import type { DashboardSummary } from '@/types/dashboard';

/** The colour each count is painted with, the same as its status elsewhere. */
const sceneTones: Record<KpiSceneName, string> = {
  'open-orders': 'border-l-foreground/25',
  working: 'border-l-primary',
  waiting: 'border-l-warning',
  ready: 'border-l-success',
  'today-appointments': 'border-l-primary',
  'pending-requests': 'border-l-warning',
};

interface DashboardMetricsProps {
  counts: DashboardSummary['counts'];
  contexts: Record<KpiSceneName, MetricContext>;
  /** Without turnos in the plan, their two counts are left out. */
  hasAppointments: boolean;
}

/** Exact shop-wide counts, independent of the bounded lists below. */
export function DashboardMetrics({ counts, contexts, hasAppointments }: DashboardMetricsProps) {
  const orderMetrics: { label: string; value: number; href: string; scene: KpiSceneName }[] = [
    {
      label: 'Órdenes abiertas',
      value: counts.openOrders,
      href: routes.serviceOrders,
      scene: 'open-orders',
    },
    {
      label: 'En trabajo',
      value: counts.inProgressOrders,
      href: routes.serviceOrderBoard,
      scene: 'working',
    },
    {
      label: 'Esperando repuestos',
      value: counts.waitingPartsOrders,
      href: routes.serviceOrderBoard,
      scene: 'waiting',
    },
    {
      label: 'Listas para entregar',
      value: counts.readyForDeliveryOrders,
      href: routes.serviceOrders,
      scene: 'ready',
    },
  ];
  const appointmentMetrics: typeof orderMetrics = [
    {
      label: 'Turnos confirmados hoy',
      value: counts.todayAppointments,
      href: routes.appointments,
      scene: 'today-appointments',
    },
    {
      label: 'Pedidos por responder',
      value: counts.pendingRequests,
      href: routes.appointments,
      scene: 'pending-requests',
    },
  ];
  const metrics = hasAppointments ? [...orderMetrics, ...appointmentMetrics] : orderMetrics;

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {metrics.map((metric) => (
        <Link
          key={metric.label}
          href={metric.href}
          className="group focus-visible:outline-ring rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <Card
            className={cn(
              'group-hover:border-primary/60 h-full border-l-4 transition-colors',
              sceneTones[metric.scene]
            )}
          >
            <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0 pb-2">
              <CardDescription>{metric.label}</CardDescription>
              <ArrowUpRightIcon
                className="text-muted-foreground group-hover:text-primary size-4 shrink-0 transition-colors"
                aria-hidden="true"
              />
            </CardHeader>
            <CardContent className="flex items-end justify-between gap-3">
              <div className="flex flex-col gap-1">
                <span className="text-4xl font-semibold tabular-nums">{metric.value}</span>
                <span
                  className={cn(
                    'text-xs',
                    contexts[metric.scene].isWarning ? 'text-warning' : 'text-muted-foreground'
                  )}
                >
                  {contexts[metric.scene].text}
                </span>
              </div>
              <KpiScene name={metric.scene} />
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  );
}
