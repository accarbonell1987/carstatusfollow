import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, cn } from '@core/ui';
import { ActivityIcon, AlertTriangleIcon, HammerIcon, PauseCircleIcon } from 'lucide-react';
import Link from 'next/link';
import React from 'react';

import { describeVehicle, formatCalendarDate } from './dashboard-display';

import { routes, repairStatusTones } from '@/shared';
import { StatusBadge } from '@/shared/components';
import type { DashboardSummary } from '@/types/dashboard';

type DashboardRepair = DashboardSummary['repairs'][number];

interface DashboardRepairsProps {
  repairs: DashboardSummary['repairs'];
  today: string;
}

/** One segment per stage: done, the one in course (paused in warning), and what is left. */
function StageSegments({ repair }: { repair: DashboardRepair }) {
  const { done, total } = repair.progress;
  return (
    <div
      className="flex gap-1"
      role="img"
      aria-label={`Avance de ${repair.title}: ${String(done)} de ${String(total)} etapas`}
    >
      {Array.from({ length: total }, (_, index) => (
        <span
          key={index}
          className={cn(
            'h-1.5 flex-1 rounded-full',
            index < done
              ? 'bg-success'
              : index === done
                ? repair.status === 'on_hold'
                  ? 'bg-warning'
                  : 'bg-primary'
                : 'bg-muted'
          )}
        />
      ))}
    </div>
  );
}

/** Compares date-only ISO values as calendar dates, not as viewer-local instants. */
export function DashboardRepairs({ repairs, today }: DashboardRepairsProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2 space-y-0">
        <div className="flex flex-col gap-1.5">
          <CardTitle>Reparaciones abiertas</CardTitle>
          <CardDescription>Avance por etapas · la fecha estimada avisa si se pasó</CardDescription>
        </div>
        <Button variant="outline" size="sm" asChild>
          <Link href={routes.repairJobs}>
            <HammerIcon />
            Todas las reparaciones
          </Link>
        </Button>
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
                className="hover:bg-muted/50 focus-visible:outline-ring flex flex-col gap-2 rounded-lg border p-4 focus-visible:outline-2"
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
                <p className="text-muted-foreground text-sm">
                  {describeVehicle(repair.vehicle)}
                  {repair.holdReason ? ` · Motivo: ${repair.holdReason}` : ''}
                </p>
                <div className="flex items-center gap-3">
                  <div className="flex-1">
                    <StageSegments repair={repair} />
                  </div>
                  <span className="text-muted-foreground text-xs tabular-nums">
                    {repair.progress.done} / {repair.progress.total}
                  </span>
                </div>
                <p className="text-sm">
                  {repair.progress.done} de {repair.progress.total} etapas terminadas
                  {repair.currentStageTitle ? ` · Etapa actual: ${repair.currentStageTitle}` : ''}
                </p>
                {repair.estimatedEndDate ? (
                  <p
                    className={cn(
                      'text-sm',
                      isOverdue ? 'text-destructive' : 'text-muted-foreground'
                    )}
                  >
                    Fecha estimada: {formatCalendarDate(repair.estimatedEndDate)}
                  </p>
                ) : null}
              </Link>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
