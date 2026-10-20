import { cn } from '@core/ui';
import Link from 'next/link';

import type { RepairJob } from '../repair-jobs.types';

import {
  daysInShop,
  describeRepairVehicle,
  formatMoney,
  repairStatusLabels,
  repairStatusTones,
  routes,
} from '@/shared';
import { RepairProgress, StatusBadge, VehicleThumbnail } from '@/shared/components';

interface RepairJobCardProps {
  job: RepairJob;
  /** The vehicle's cover link, when it has one. */
  coverUrl: string | undefined;
  currency: string;
  now: Date;
  /** The repair that needs looking at first: drawn in the theme colour, like a featured build. */
  isHighlighted: boolean;
  /** Whether a stage of this repair is past its estimated day. */
  isLate: boolean;
}

/** A repair at a glance: what car, how far along, what it cost and how long it has been in. */
export function RepairJobCard({
  job,
  coverUrl,
  currency,
  now,
  isHighlighted,
  isLate,
}: RepairJobCardProps) {
  const currentStage = job.stages.find((stage) => stage.id === job.currentStageId);
  const until = job.finishedAt ? new Date(job.finishedAt) : now;
  const facts = [
    { value: formatMoney(job.costs.spent, currency), label: 'Gastado' },
    { value: `${String(job.progress.done)}/${String(job.progress.total)}`, label: 'Etapas' },
    { value: String(daysInShop(job.startedAt, until)), label: 'Días' },
  ];

  return (
    <Link
      href={routes.repairJob(job.id)}
      className={cn(
        'group flex flex-col overflow-hidden rounded-xl border transition-shadow hover:shadow-md focus-visible:outline-2',
        isHighlighted ? 'bg-primary text-primary-foreground border-primary' : 'bg-card'
      )}
    >
      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <VehicleThumbnail url={coverUrl} size="md" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold tracking-widest uppercase opacity-70">
              Reparación {String(job.number).padStart(2, '0')}
            </p>
            <h2 className="mt-1 truncate text-lg leading-tight font-bold tracking-tight uppercase">
              {describeRepairVehicle(job.vehicle)}
            </h2>
            <p className="truncate text-sm opacity-80">{job.title}</p>
          </div>
          {isHighlighted ? (
            // On the theme colour a filled badge would vanish; an outline keeps it readable.
            <span className="shrink-0 rounded-sm border border-current px-2 py-0.5 text-xs font-semibold">
              {repairStatusLabels[job.status]}
            </span>
          ) : (
            <StatusBadge tone={repairStatusTones[job.status]}>
              {repairStatusLabels[job.status]}
            </StatusBadge>
          )}
        </div>
        <RepairProgress progress={job.progress} isInverted={isHighlighted} />
        <p className="truncate text-xs">
          {job.status === 'on_hold' && job.holdReason ? (
            <span className="font-medium">Pausada: {job.holdReason}</span>
          ) : currentStage ? (
            <>
              <span className="opacity-70">Ahora: </span>
              <span className="font-medium">{currentStage.title}</span>
              {isLate ? <span className="font-semibold"> · Atrasada</span> : null}
            </>
          ) : (
            <span className="opacity-70">{job.customer.name}</span>
          )}
        </p>
      </div>
      <dl
        className={cn(
          'mt-auto grid grid-cols-3 border-t',
          isHighlighted ? 'border-primary-foreground/20' : ''
        )}
      >
        {facts.map((fact, index) => (
          <div
            key={fact.label}
            className={cn(
              'px-4 py-3',
              index > 0 && (isHighlighted ? 'border-primary-foreground/20 border-l' : 'border-l')
            )}
          >
            <dd className="truncate text-sm font-bold tabular-nums">{fact.value}</dd>
            <dt className="text-[0.65rem] font-semibold tracking-widest uppercase opacity-70">
              {fact.label}
            </dt>
          </div>
        ))}
      </dl>
    </Link>
  );
}
