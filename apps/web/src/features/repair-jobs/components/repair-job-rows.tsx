import { Button, cn, Progress } from '@core/ui';
import { ArrowRightIcon, HistoryIcon } from 'lucide-react';
import Link from 'next/link';

import { describeCurrentStage, describeProgress } from '../repair-job-list';
import type { RepairJob } from '../repair-jobs.types';

import { formatCalendarDate, repairStatusTones, routes } from '@/shared';
import { NomenclatorText, PlateTag, StatusBadge, VehicleThumbnail } from '@/shared/components';

/** The row's columns, shared with the header above the list so both line up. */
const ROW_COLUMNS =
  'md:grid-cols-[3.5rem_minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,8rem)_4.5rem_6rem]';

interface RepairJobRowsProps {
  jobs: RepairJob[];
  /** Each vehicle's cover link, by vehicle id. */
  covers: Record<string, string>;
  selectedId: string | null;
  onSelect: (job: RepairJob) => void;
  isLate: (job: RepairJob) => boolean;
}

/** One line per repair: what it is, whose car, how far along and when it should be done. */
export function RepairJobRows({ jobs, covers, selectedId, onSelect, isLate }: RepairJobRowsProps) {
  return (
    <div className="flex flex-col gap-2">
      <div
        aria-hidden="true"
        className="text-muted-foreground hidden items-center gap-2 pr-2 text-xs font-semibold md:flex"
      >
        <span className={cn('grid min-w-0 flex-1 gap-3 px-2', ROW_COLUMNS)}>
          <span />
          <span>Reparación</span>
          <span>Vehículo</span>
          <span>Avance</span>
          <span>Estimada</span>
          <span>Estado</span>
        </span>
        <span className="w-18 shrink-0" />
      </div>
      <ul className="flex flex-col gap-2" aria-label="Reparaciones">
        {jobs.map((job) => {
          const isSelected = job.id === selectedId;
          const isJobLate = isLate(job);
          const status = isJobLate
            ? { tone: 'danger' as const, label: 'ATRASADA' }
            : {
                tone: repairStatusTones[job.status],
                label: <NomenclatorText group="RPR" code={job.status} />,
              };
          const name = `Reparación #${String(job.number).padStart(2, '0')} · ${job.title}`;
          return (
            <li
              key={job.id}
              className={cn(
                'bg-card flex items-center gap-2 rounded-lg border pr-2 transition-colors',
                isSelected ? 'border-primary ring-ring/20 ring-2' : 'hover:bg-muted/50'
              )}
            >
              <button
                type="button"
                className={cn(
                  'focus-visible:ring-ring grid min-w-0 flex-1 grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-l-lg p-2 text-left outline-none focus-visible:ring-2',
                  ROW_COLUMNS
                )}
                aria-pressed={isSelected}
                onClick={() => {
                  onSelect(job);
                }}
              >
                <VehicleThumbnail url={covers[job.vehicle.id]} size="md" />
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate font-medium">{name}</span>
                  <span className="text-muted-foreground truncate text-xs">
                    {describeCurrentStage(job)}
                  </span>
                  <span className="text-muted-foreground truncate text-xs md:hidden">
                    {job.vehicle.make} {job.vehicle.model} · {describeProgress(job)}
                  </span>
                  <span className="md:hidden">
                    <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                  </span>
                </span>
                <span className="hidden min-w-0 flex-col gap-0.5 md:flex">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="truncate text-sm">
                      {job.vehicle.make} {job.vehicle.model}
                    </span>
                    {job.vehicle.plate ? <PlateTag plate={job.vehicle.plate} /> : null}
                  </span>
                  <span className="text-muted-foreground truncate text-xs">
                    {job.customer.name}
                  </span>
                </span>
                <span className="hidden min-w-0 flex-col gap-1 md:flex">
                  <Progress
                    value={job.progress.percent}
                    aria-label={`Avance: ${String(job.progress.percent)}%`}
                    className={cn('h-1.5', job.status === 'finished' && '[&>*]:bg-success')}
                  />
                  <span className="text-muted-foreground text-xs">{describeProgress(job)}</span>
                </span>
                <span
                  className={cn(
                    'hidden text-sm font-medium md:block',
                    isJobLate && 'text-destructive'
                  )}
                >
                  {job.estimatedEndDate ? formatCalendarDate(job.estimatedEndDate) : 'Sin fecha'}
                </span>
                <span className="hidden min-w-0 md:block">
                  <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                </span>
              </button>
              <span className="flex shrink-0 items-center justify-end gap-1 md:w-18">
                <Button variant="ghost" size="icon-sm" asChild className="hidden sm:inline-flex">
                  <Link
                    href={routes.vehicleHistory(job.vehicle.id)}
                    aria-label={`Historial del vehículo · ${name}`}
                    title="Historial del vehículo"
                  >
                    <HistoryIcon />
                  </Link>
                </Button>
                <Button variant="ghost" size="icon-sm" asChild>
                  <Link
                    href={routes.repairJob(job.id)}
                    aria-label={`Abrir · ${name}`}
                    title="Abrir"
                  >
                    <ArrowRightIcon />
                  </Link>
                </Button>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
