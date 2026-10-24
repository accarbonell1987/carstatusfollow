import { Alert, AlertDescription, Card, CardContent, CardHeader } from '@core/ui';
import { PauseIcon } from 'lucide-react';

import { formatDate, toPortalTimelineStage, type PortalRepair } from '../portal.types';

import { formatCalendarDate, formatMoney, repairStatusTones } from '@/shared';
import {
  NomenclatorText,
  RepairCostsBar,
  RepairProgress,
  StageTimeline,
  StatusBadge,
} from '@/shared/components';

interface RepairCardProps {
  repair: PortalRepair;
  currency: string;
  today: string;
}

/**
 * A long repair the way the customer follows it: how far along it is, each stage and, when
 * the shop shows them, what it costs so far.
 */
export function RepairCard({ repair, currency, today }: RepairCardProps) {
  const { costs } = repair;
  const facts = [
    { label: 'En el taller desde', value: formatDate(repair.startedAt) },
    repair.finishedAt
      ? { label: 'Terminada', value: formatDate(repair.finishedAt) }
      : repair.estimatedEndDate
        ? { label: 'Entrega estimada', value: formatCalendarDate(repair.estimatedEndDate) }
        : null,
  ].filter((fact) => fact !== null);

  return (
    <Card className="overflow-hidden">
      <CardHeader className="from-muted/60 to-card flex flex-col gap-4 bg-gradient-to-b">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <span className="text-muted-foreground text-xs font-semibold tracking-widest uppercase">
              Reparación {String(repair.number).padStart(2, '0')}
            </span>
            <h3 className="text-lg leading-tight font-bold tracking-tight uppercase">
              {repair.title}
            </h3>
          </div>
          <StatusBadge tone={repairStatusTones[repair.status]}>
            <NomenclatorText group="RPR" code={repair.status} />
          </StatusBadge>
        </div>
        {repair.summary ? <p className="text-sm">{repair.summary}</p> : null}
        {repair.holdReason ? (
          <Alert className="border-warning/50 bg-warning/10">
            <PauseIcon />
            <AlertDescription>
              <span>
                <strong>Pausada:</strong> {repair.holdReason}
              </span>
            </AlertDescription>
          </Alert>
        ) : null}
        <RepairProgress progress={repair.progress} size="large" />
        <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
          {facts.map((fact) => (
            <div key={fact.label} className="flex gap-1">
              <dt className="text-muted-foreground">{fact.label}:</dt>
              <dd className="font-medium">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </CardHeader>
      <CardContent className="flex flex-col gap-6 pt-6">
        <StageTimeline
          stages={repair.stages.map(toPortalTimelineStage)}
          currentStageId={repair.currentStageId}
          today={today}
          currency={costs ? currency : undefined}
        />
        {costs ? (
          <section className="flex flex-col gap-3 border-t pt-4" aria-label="Costos">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-muted-foreground text-xs font-semibold tracking-widest uppercase">
                Gastado hasta ahora
              </span>
              <span className="text-lg font-bold whitespace-nowrap tabular-nums">
                {formatMoney(costs.spent, currency)}
              </span>
            </div>
            <RepairCostsBar amounts={repair.stages.map((stage) => stage.spent ?? 0)} />
            {costs.estimated > 0 ? (
              <p className="text-muted-foreground text-xs">
                Presupuesto estimado: {formatMoney(costs.estimated, currency)}
              </p>
            ) : null}
          </section>
        ) : null}
      </CardContent>
    </Card>
  );
}
