import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@core/ui';
import { AlertTriangleIcon, Clock3Icon, PauseCircleIcon, PackageIcon } from 'lucide-react';
import Link from 'next/link';
import React from 'react';

import { formatCalendarDate, formatShopDate, describeVehicle } from './dashboard-display';

import { routes } from '@/shared';
import { StatusBadge } from '@/shared/components';
import type { StatusTone } from '@/shared/status-tones';
import type { DashboardSummary } from '@/types/dashboard';

interface DashboardAttentionProps {
  attention: DashboardSummary['attention'];
  timezone: string;
}

const reasonLabels = {
  overdue_repair: 'Reparación con fecha vencida',
  paused_repair: 'Reparación en pausa',
  waiting_parts: 'Esperando repuestos',
  pending_request: 'Pedido de turno por responder',
  oldest_order: 'Orden abierta hace más tiempo',
} as const;

const reasonTones: Record<DashboardSummary['attention'][number]['reason'], StatusTone> = {
  overdue_repair: 'danger',
  paused_repair: 'warning',
  waiting_parts: 'warning',
  pending_request: 'warning',
  oldest_order: 'neutral',
};

const reasonIcons = {
  overdue_repair: AlertTriangleIcon,
  paused_repair: PauseCircleIcon,
  waiting_parts: PackageIcon,
  pending_request: Clock3Icon,
  oldest_order: Clock3Icon,
} as const;

/** Reason labels belong to the UI; free-form customer and repair text remains as stored. */
export function DashboardAttention({ attention, timezone }: DashboardAttentionProps) {
  const attentionPath = (item: DashboardSummary['attention'][number]) =>
    item.kind === 'repair'
      ? routes.repairJob(item.id)
      : item.kind === 'order'
        ? routes.serviceOrder(item.id)
        : routes.appointments;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Necesita atención</CardTitle>
        <CardDescription>Prioridades del taller, no una lista completa</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {attention.length === 0 ? (
          <p className="text-muted-foreground text-sm">No hay pendientes destacados por ahora.</p>
        ) : (
          attention.map((item) => {
            const ReasonIcon = reasonIcons[item.reason];
            return (
              <Link
                key={`${item.kind}-${item.id}`}
                href={attentionPath(item)}
                className="hover:bg-muted/50 focus-visible:outline-ring block rounded-lg border p-3 focus-visible:outline-2"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">
                    {item.reason === 'pending_request' ? item.customer.name : item.title}
                  </span>
                  <StatusBadge tone={reasonTones[item.reason]}>
                    <ReasonIcon className="mr-1 size-3" aria-hidden="true" />
                    {reasonLabels[item.reason]}
                  </StatusBadge>
                </div>
                <p className="text-muted-foreground text-sm">
                  {item.reason === 'pending_request'
                    ? describeVehicle(item.vehicle)
                    : `${describeVehicle(item.vehicle)} · ${item.customer.name}`}
                </p>
                {item.description ? <p className="text-sm">{item.description}</p> : null}
                {item.openedAt ? (
                  <p className="text-muted-foreground text-sm">
                    {item.kind === 'appointment' ? 'Solicitado el' : 'Abierta el'}{' '}
                    {formatShopDate(item.openedAt, timezone, {
                      day: 'numeric',
                      month: 'numeric',
                      year: 'numeric',
                    })}
                  </p>
                ) : null}
                {item.estimatedEndDate ? (
                  <p className="text-muted-foreground text-sm">
                    Fecha estimada: {formatCalendarDate(item.estimatedEndDate)}
                  </p>
                ) : null}
              </Link>
            );
          })
        )}
        <Link
          href={routes.serviceOrderBoard}
          className="text-primary inline-block text-sm font-medium underline underline-offset-4"
        >
          Ver tablero de órdenes
        </Link>
      </CardContent>
    </Card>
  );
}
