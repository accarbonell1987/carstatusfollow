import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, cn } from '@core/ui';
import {
  AlertTriangleIcon,
  ArrowRightIcon,
  Clock3Icon,
  KanbanSquareIcon,
  PackageIcon,
  PauseCircleIcon,
  ReplyIcon,
} from 'lucide-react';
import Link from 'next/link';
import React from 'react';

import { formatCalendarDate, formatShopDate, describeVehicle } from './dashboard-display';

import { routes } from '@/shared';
import { StatusBadge } from '@/shared/components';
import type { StatusTone } from '@/shared/status-tones';
import type { DashboardSummary } from '@/types/dashboard';

type AttentionItem = DashboardSummary['attention'][number];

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

const reasonTones: Record<AttentionItem['reason'], StatusTone> = {
  overdue_repair: 'danger',
  paused_repair: 'warning',
  waiting_parts: 'warning',
  pending_request: 'warning',
  oldest_order: 'neutral',
};

/** The tinted square behind each reason's icon, in the same tone as its badge. */
const reasonChips: Record<AttentionItem['reason'], string> = {
  overdue_repair: 'bg-destructive/10 text-destructive',
  paused_repair: 'bg-warning/15 text-warning',
  waiting_parts: 'bg-warning/15 text-warning',
  pending_request: 'bg-warning/15 text-warning',
  oldest_order: 'bg-muted text-muted-foreground',
};

const reasonIcons = {
  overdue_repair: AlertTriangleIcon,
  paused_repair: PauseCircleIcon,
  waiting_parts: PackageIcon,
  pending_request: Clock3Icon,
  oldest_order: Clock3Icon,
} as const;

function attentionPath(item: AttentionItem): string {
  return item.kind === 'repair'
    ? routes.repairJob(item.id)
    : item.kind === 'order'
      ? routes.serviceOrder(item.id)
      : routes.appointments;
}

/** Reason labels belong to the UI; free-form customer and repair text remains as stored. */
export function DashboardAttention({ attention, timezone }: DashboardAttentionProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2 space-y-0">
        <div className="flex flex-col gap-1.5">
          <CardTitle>Necesita atención</CardTitle>
          <CardDescription>Prioridades del taller, no una lista completa</CardDescription>
        </div>
        <Button variant="outline" size="sm" asChild>
          <Link href={routes.serviceOrderBoard}>
            <KanbanSquareIcon />
            Ver tablero
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
        {attention.length === 0 ? (
          <p className="text-muted-foreground text-sm">No hay pendientes destacados por ahora.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {attention.map((item) => {
              const ReasonIcon = reasonIcons[item.reason];
              return (
                <li
                  key={`${item.kind}-${item.id}`}
                  className="flex items-start gap-3 rounded-lg border p-3"
                >
                  <span
                    className={cn(
                      'flex size-8 shrink-0 items-center justify-center rounded-md',
                      reasonChips[item.reason]
                    )}
                    aria-hidden="true"
                  >
                    <ReasonIcon className="size-4" />
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">
                        {item.reason === 'pending_request' ? item.customer.name : item.title}
                      </span>
                      <StatusBadge tone={reasonTones[item.reason]}>
                        {reasonLabels[item.reason]}
                      </StatusBadge>
                    </div>
                    <p className="text-muted-foreground">
                      {item.reason === 'pending_request'
                        ? describeVehicle(item.vehicle)
                        : `${describeVehicle(item.vehicle)} · ${item.customer.name}`}
                    </p>
                    {item.description ? <p>{item.description}</p> : null}
                    {item.openedAt ? (
                      <p className="text-muted-foreground">
                        {item.kind === 'appointment' ? 'Solicitado el' : 'Abierta el'}{' '}
                        {formatShopDate(item.openedAt, timezone, {
                          day: 'numeric',
                          month: 'numeric',
                          year: 'numeric',
                        })}
                      </p>
                    ) : null}
                    {item.estimatedEndDate ? (
                      <p className="text-muted-foreground">
                        Fecha estimada: {formatCalendarDate(item.estimatedEndDate)}
                      </p>
                    ) : null}
                  </div>
                  <Button variant="outline" size="sm" asChild>
                    <Link href={attentionPath(item)}>
                      {item.kind === 'appointment' ? <ReplyIcon /> : <ArrowRightIcon />}
                      {item.kind === 'appointment' ? 'Responder' : 'Abrir'}
                    </Link>
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
