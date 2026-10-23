import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@core/ui';
import { CalendarDaysIcon, ClipboardPlusIcon } from 'lucide-react';
import Link from 'next/link';
import React from 'react';

import { describeVehicle, formatShopDate } from './dashboard-display';

import { routes } from '@/shared';
import { InitialsAvatar } from '@/shared/components';
import type { DashboardSummary } from '@/types/dashboard';

interface DashboardAgendaProps {
  appointments: DashboardSummary['appointments'];
  timezone: string;
  /** Who may open an order: they get "Recibir" on each appointment. */
  canWriteRecords: boolean;
}

/** The API supplies chronological shop-day appointments; only display times are localized. */
export function DashboardAgenda({ appointments, timezone, canWriteRecords }: DashboardAgendaProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2 space-y-0">
        <div className="flex flex-col gap-1.5">
          <CardTitle>Agenda de hoy</CardTitle>
          <CardDescription>Turnos confirmados · hora del taller</CardDescription>
        </div>
        <Button variant="outline" size="sm" asChild>
          <Link href={routes.appointments}>
            <CalendarDaysIcon />
            Todos los turnos
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
        {appointments.length === 0 ? (
          <p className="text-muted-foreground text-sm">No hay turnos confirmados para hoy.</p>
        ) : (
          <ul className="divide-y">
            {appointments.map((item) => (
              <li key={item.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                <time
                  dateTime={item.scheduledAt}
                  className="w-12 shrink-0 font-semibold tabular-nums"
                >
                  {formatShopDate(item.scheduledAt, timezone, {
                    hour: '2-digit',
                    minute: '2-digit',
                    hourCycle: 'h23',
                  })}
                </time>
                <InitialsAvatar name={item.customer.name} size="sm" />
                <span className="min-w-0 flex-1 text-sm">
                  <strong className="block truncate">{describeVehicle(item.vehicle)}</strong>
                  <span className="text-muted-foreground">
                    {item.customer.name}
                    {item.serviceTypeName ? ` · ${item.serviceTypeName}` : ''}
                    {item.reason ? ` · ${item.reason}` : ''}
                  </span>
                </span>
                {canWriteRecords ? (
                  <Button variant="outline" size="sm" asChild>
                    <Link href={routes.newReceptionFor(item.vehicle.id)}>
                      <ClipboardPlusIcon />
                      Recibir
                    </Link>
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
