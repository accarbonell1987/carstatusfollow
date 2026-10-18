import { Card, CardContent, CardDescription, CardHeader, CardTitle, Progress } from '@core/ui';
import { AlertTriangleIcon, ActivityIcon, PauseCircleIcon } from 'lucide-react';
import Link from 'next/link';
import React from 'react';

import { describeVehicle, formatCalendarDate } from './dashboard-display';

import { routes, repairStatusTones } from '@/shared';
import { StatusBadge } from '@/shared/components';
import type { DashboardSummary } from '@/types/dashboard';

interface DashboardRepairsProps {
  repairs: DashboardSummary['repairs'];
  today: string;
}

/** Compares date-only ISO values as calendar dates, not as viewer-local instants. */
export function DashboardRepairs({ repairs, today }: DashboardRepairsProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Reparaciones abiertas</CardTitle>
        <CardDescription>Avance en etapas, no horas de trabajo</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3 md:grid-cols-2">
        {repairs.length === 0 ? (
          <p className="text-muted-foreground text-sm">No hay reparaciones abiertas.</p>
        ) : (
          repairs.map((repair) => {
            const isOverdue = repair.estimatedEndDate !== null && repair.estimatedEndDate < today;
            return (
              <Link
                key={repair.id}
                href={routes.repairJob(repair.id)}
                className="hover:bg-muted/50 focus-visible:outline-ring rounded-lg border p-4 focus-visible:outline-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong>
                    #{repair.number} · {repair.title}
                  </strong>
                  <span className="flex flex-wrap gap-1">
                    <StatusBadge tone={repairStatusTones[repair.status]}>
                      {repair.status === 'on_hold' ? (
                        <PauseCircleIcon className="mr-1 size-3" aria-hidden="true" />
                      ) : (
                        <ActivityIcon className="mr-1 size-3" aria-hidden="true" />
                      )}
                      {repair.status === 'on_hold' ? 'En pausa' : 'Activa'}
                    </StatusBadge>
                    {isOverdue ? (
                      <StatusBadge tone="danger">
                        <AlertTriangleIcon className="mr-1 size-3" aria-hidden="true" />
                        Fecha vencida
                      </StatusBadge>
                    ) : null}
                  </span>
                </div>
                <p className="text-muted-foreground text-sm">{describeVehicle(repair.vehicle)}</p>
                <p className="mt-2 text-sm">
                  {repair.progress.done} de {repair.progress.total} etapas terminadas
                </p>
                <Progress
                  value={repair.progress.percent}
                  aria-label={`Avance de ${repair.title}: ${String(repair.progress.done)} de ${String(repair.progress.total)} etapas`}
                />
                {repair.currentStageTitle ? (
                  <p className="mt-2 text-sm">Etapa actual: {repair.currentStageTitle}</p>
                ) : null}
                {repair.estimatedEndDate ? (
                  <p className="text-muted-foreground mt-2 text-sm">
                    Fecha estimada: {formatCalendarDate(repair.estimatedEndDate)}
                  </p>
                ) : null}
                {repair.holdReason ? (
                  <p className="text-muted-foreground text-sm">Motivo: {repair.holdReason}</p>
                ) : null}
              </Link>
            );
          })
        )}
        <Link
          href={routes.repairJobs}
          className="text-primary self-end text-sm font-medium underline underline-offset-4"
        >
          Ver todas las reparaciones
        </Link>
      </CardContent>
    </Card>
  );
}
