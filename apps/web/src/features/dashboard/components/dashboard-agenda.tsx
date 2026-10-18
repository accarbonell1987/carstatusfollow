import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@core/ui';
import Link from 'next/link';
import React from 'react';

import { describeVehicle, formatShopDate } from './dashboard-display';

import { routes } from '@/shared';
import type { DashboardSummary } from '@/types/dashboard';

interface DashboardAgendaProps {
  appointments: DashboardSummary['appointments'];
  timezone: string;
}

/** The API supplies chronological shop-day appointments; only display times are localized. */
export function DashboardAgenda({ appointments, timezone }: DashboardAgendaProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Agenda de hoy</CardTitle>
        <CardDescription>Turnos confirmados · hora del taller</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {appointments.length === 0 ? (
          <p className="text-muted-foreground text-sm">No hay turnos confirmados para hoy.</p>
        ) : (
          appointments.map((item) => (
            <Link
              key={item.id}
              href={routes.appointments}
              className="hover:bg-muted/50 focus-visible:outline-ring flex gap-4 rounded-lg border p-3 focus-visible:outline-2"
            >
              <time dateTime={item.scheduledAt} className="font-semibold tabular-nums">
                {formatShopDate(item.scheduledAt, timezone, {
                  hour: '2-digit',
                  minute: '2-digit',
                  hourCycle: 'h23',
                })}
              </time>
              <span className="text-sm">
                <strong className="block">{describeVehicle(item.vehicle)}</strong>
                {item.customer.name}
                {item.serviceTypeName ? ` · ${item.serviceTypeName}` : ''}
                {item.reason ? ` · ${item.reason}` : ''}
              </span>
            </Link>
          ))
        )}
        <Link
          href={routes.appointments}
          className="text-primary inline-block text-sm font-medium underline underline-offset-4"
        >
          Ver todos los turnos
        </Link>
      </CardContent>
    </Card>
  );
}
