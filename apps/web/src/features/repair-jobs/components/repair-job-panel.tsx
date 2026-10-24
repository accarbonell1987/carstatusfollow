import { Button, Card, CardContent, CardHeader, Progress } from '@core/ui';
import { ArrowRightIcon, ExternalLinkIcon, XIcon } from 'lucide-react';
import Link from 'next/link';

import { describeProgress } from '../repair-job-list';
import type { RepairJob } from '../repair-jobs.types';

import {
  daysInShop,
  formatCalendarDate,
  formatMoney,
  repairStatusTones,
  routes,
  todayCalendarDate,
  toShopTimelineStage,
} from '@/shared';
import {
  NomenclatorText,
  PlateTag,
  StageTimeline,
  StatusBadge,
  WhatsAppButton,
} from '@/shared/components';

interface RepairJobPanelProps {
  job: RepairJob;
  currency: string;
  now: Date;
  /** What to tell the customer about the repair; the button opens WhatsApp with it. */
  customerMessage: string;
  onClose: () => void;
}

/** The repair picked in the list: its stages and what it cost, without leaving the list. */
export function RepairJobPanel({
  job,
  currency,
  now,
  customerMessage,
  onClose,
}: RepairJobPanelProps) {
  const until = job.finishedAt ? new Date(job.finishedAt) : now;
  const days = daysInShop(job.startedAt, until);
  const { costs } = job;
  const budgetPercent =
    costs.estimated > 0 ? Math.min(100, Math.round((costs.spent / costs.estimated) * 100)) : 0;

  return (
    <Card className="gap-0">
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-muted-foreground flex flex-wrap items-center gap-2 text-xs">
            <StatusBadge tone={repairStatusTones[job.status]}>
              <NomenclatorText group="RPR" code={job.status} />
            </StatusBadge>
            {days} {days === 1 ? 'día' : 'días'} en el taller
          </p>
          <h2 className="text-lg leading-tight font-bold">
            Reparación #{String(job.number).padStart(2, '0')} · {job.title}
          </h2>
          <p className="text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            {job.vehicle.make} {job.vehicle.model}
            {job.vehicle.plate ? <PlateTag plate={job.vehicle.plate} /> : null}· {job.customer.name}
          </p>
        </div>
        <Button variant="ghost" size="icon-sm" aria-label="Cerrar" onClick={onClose}>
          <XIcon />
        </Button>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <Progress
            value={job.progress.percent}
            aria-label={`Avance: ${String(job.progress.percent)}%`}
            className="h-1.5"
          />
          <span className="text-muted-foreground text-xs">
            {describeProgress(job)}
            {job.estimatedEndDate
              ? ` · estimada para el ${formatCalendarDate(job.estimatedEndDate)}`
              : ''}
          </span>
        </div>

        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
              Etapas
            </h3>
            <Button variant="ghost" size="sm" asChild>
              <Link href={routes.repairJob(job.id)}>
                <ExternalLinkIcon />
                Ver todo
              </Link>
            </Button>
          </div>
          <StageTimeline
            stages={job.stages.map(toShopTimelineStage)}
            currentStageId={job.status === 'cancelled' ? null : job.currentStageId}
            today={todayCalendarDate(now)}
            currency={currency}
            orderHref={routes.serviceOrder}
            isLateShown
          />
        </section>

        <section className="flex flex-col gap-3 border-t pt-4">
          <h3 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
            Costos
          </h3>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-2xl font-bold tabular-nums">
              {formatMoney(costs.spent, currency)}
            </span>
            {costs.estimated > 0 ? (
              <span className="text-muted-foreground text-xs">
                de {formatMoney(costs.estimated, currency)} presupuestado
              </span>
            ) : null}
          </div>
          {costs.estimated > 0 ? (
            <Progress value={budgetPercent} aria-label="Presupuesto usado" className="h-1.5" />
          ) : null}
          <dl className="grid grid-cols-2 gap-2">
            {[
              { label: 'Mano de obra', value: costs.labor },
              { label: 'Repuestos', value: costs.parts },
            ].map((fact) => (
              <div key={fact.label} className="bg-muted/60 rounded-lg p-3">
                <dt className="text-muted-foreground text-xs">{fact.label}</dt>
                <dd className="text-sm font-semibold tabular-nums">
                  {formatMoney(fact.value, currency)}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <div className="flex items-center justify-between gap-2 border-t pt-4">
          <WhatsAppButton phone={job.customer.phone} message={customerMessage} />
          <Button size="sm" asChild>
            <Link href={routes.repairJob(job.id)}>
              Abrir
              <ArrowRightIcon />
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
