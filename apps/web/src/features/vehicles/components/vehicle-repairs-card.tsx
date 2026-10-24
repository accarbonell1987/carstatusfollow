import { Button, Card, CardContent, CardHeader, CardTitle } from '@core/ui';
import { HammerIcon, PlusIcon } from 'lucide-react';
import Link from 'next/link';

import { repairStatusTones, routes } from '@/shared';
import { NomenclatorText, RepairProgress, StatusBadge } from '@/shared/components';
import type { RepairJob } from '@/types/entities';

interface VehicleRepairsCardProps {
  jobs: RepairJob[];
  /** Every repair of the vehicle; more than `jobs` adds a link to the full list. */
  total: number;
  isLoading: boolean;
  /** Where to open a new repair; without it the person only reads. */
  newRepairHref?: string | undefined;
  allRepairsHref: string;
}

/** The long jobs this vehicle had, newest first, each with how far along it is. */
export function VehicleRepairsCard({
  jobs,
  total,
  isLoading,
  newRepairHref,
  allRepairsHref,
}: VehicleRepairsCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <CardTitle className="flex items-center gap-2">
          <HammerIcon className="text-primary h-5 w-5" />
          Reparaciones
        </CardTitle>
        {newRepairHref ? (
          <Button variant="outline" size="sm" asChild>
            <Link href={newRepairHref}>
              <PlusIcon />
              Nueva reparación
            </Link>
          </Button>
        ) : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {isLoading ? (
          <p className="text-muted-foreground text-sm">Cargando…</p>
        ) : jobs.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            Sin reparaciones. Abrí una cuando el trabajo lleve varias etapas, como un motor.
          </p>
        ) : (
          jobs.map((job) => (
            <Link
              key={job.id}
              href={routes.repairJob(job.id)}
              className="hover:bg-muted/50 flex flex-col gap-2 rounded-lg border p-3 transition-colors focus-visible:outline-2"
            >
              <span className="flex items-center justify-between gap-3">
                <span className="min-w-0 truncate text-sm font-medium">
                  <span className="text-muted-foreground mr-2 font-mono text-xs">
                    {String(job.number).padStart(2, '0')}
                  </span>
                  {job.title}
                </span>
                <StatusBadge tone={repairStatusTones[job.status]}>
                  <NomenclatorText group="RPR" code={job.status} />
                </StatusBadge>
              </span>
              <RepairProgress progress={job.progress} />
            </Link>
          ))
        )}
        {total > jobs.length ? (
          <Link href={allRepairsHref} className="text-primary text-xs hover:underline">
            Ver las {total} reparaciones
          </Link>
        ) : null}
      </CardContent>
    </Card>
  );
}
