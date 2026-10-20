import { Card, CardContent, CardDescription, CardHeader } from '@core/ui';
import Link from 'next/link';
import React from 'react';

import { KpiScene } from './kpi-scene';
import type { KpiSceneName } from './kpi-scene';

import { routes } from '@/shared';
import type { DashboardSummary } from '@/types/dashboard';

interface DashboardMetricsProps {
  counts: DashboardSummary['counts'];
  /** Without turnos in the plan, their two counts are left out. */
  hasAppointments: boolean;
}

/** Exact shop-wide counts, independent of the bounded lists below. */
export function DashboardMetrics({ counts, hasAppointments }: DashboardMetricsProps) {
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
          <Card className="group-hover:border-primary/60 h-full transition-colors">
            <CardHeader className="pb-2">
              <CardDescription>{metric.label}</CardDescription>
            </CardHeader>
            <CardContent className="flex items-end justify-between gap-3">
              <span className="text-4xl font-semibold tabular-nums">{metric.value}</span>
              <KpiScene name={metric.scene} />
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  );
}
