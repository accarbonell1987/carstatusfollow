import { Button, cn } from '@core/ui';
import {
  CheckIcon,
  ClipboardIcon,
  ExternalLinkIcon,
  LinkIcon,
  MinusIcon,
  PlusIcon,
} from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

import type { RepairStage } from '../repair-jobs.types';

import {
  formatCalendarDate,
  formatMoney,
  isStageLate,
  orderStatusLabels,
  orderStatusTones,
  routes,
  stageStateLabels,
  toShopTimelineStage,
} from '@/shared';
import { StatusBadge } from '@/shared/components';

const dayFormat = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short' });

interface StageCardsProps {
  stages: RepairStage[];
  /** The stage the shop is on; null when the repair is cancelled or every stage is done. */
  currentStageId: string | null;
  today: string;
  currency: string;
  isSaving: boolean;
  /** Without these the person only reads. */
  onOpenOrder?: ((stage: RepairStage) => void) | undefined;
  onLinkOrder?: ((stage: RepairStage) => void) | undefined;
  /** The ⋯ menu of a stage, built by the page. */
  renderMenu?: ((stage: RepairStage) => ReactNode) | undefined;
}

/** The stages of a repair as cards: what each one is, its order and what it cost. */
export function StageCards({
  stages,
  currentStageId,
  today,
  currency,
  isSaving,
  onOpenOrder,
  onLinkOrder,
  renderMenu,
}: StageCardsProps) {
  return (
    <ol className="flex flex-col gap-3" aria-label="Etapas de la reparación">
      {stages.map((stage, index) => {
        const isCurrent = stage.id === currentStageId;
        const amount = toShopTimelineStage(stage).amount;
        const order = stage.order;
        const canStartOrder = order === null && !stage.isSkipped;
        return (
          <li
            key={stage.id}
            aria-current={isCurrent ? 'step' : undefined}
            className={cn(
              'grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-lg border p-4',
              isCurrent && 'border-primary ring-ring/20 ring-2',
              stage.isSkipped && 'bg-muted/40'
            )}
          >
            <StageMark stage={stage} number={index + 1} isCurrent={isCurrent} />
            <div className="flex min-w-0 flex-col gap-2">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-col gap-1">
                  <h3
                    className={cn(
                      'flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold',
                      stage.isSkipped && 'text-muted-foreground line-through'
                    )}
                  >
                    Etapa {index + 1} · {stage.title}
                    {stage.isExternal ? (
                      <StatusBadge tone="warning">Afuera del taller</StatusBadge>
                    ) : null}
                    {stage.state === 'waiting_parts' ? (
                      <StatusBadge tone="warning">{stageStateLabels.waiting_parts}</StatusBadge>
                    ) : null}
                    {isStageLate(stage, today) ? (
                      <StatusBadge tone="danger">Atrasada</StatusBadge>
                    ) : null}
                    {stage.isSkipped ? <StatusBadge tone="muted">Salteada</StatusBadge> : null}
                  </h3>
                  {stage.customerNote || stage.estimatedEndDate ? (
                    <p className="text-muted-foreground text-sm">
                      {stage.customerNote}
                      {stage.customerNote && stage.estimatedEndDate ? ' · ' : ''}
                      {stage.estimatedEndDate && stage.state !== 'done'
                        ? `para el ${formatCalendarDate(stage.estimatedEndDate)}`
                        : ''}
                    </p>
                  ) : null}
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  {amount ? (
                    <span className="text-sm font-semibold tabular-nums">
                      {formatMoney(amount.value, currency)}
                      {amount.isEstimate ? ' est.' : ''}
                    </span>
                  ) : null}
                  {renderMenu?.(stage)}
                </div>
              </div>
              {order ? (
                <p className="flex flex-wrap items-center gap-2 text-sm">
                  <ClipboardIcon className="text-muted-foreground size-4" aria-hidden />
                  <span className="font-medium">
                    Orden #{String(order.number).padStart(4, '0')}
                  </span>
                  <StatusBadge tone={orderStatusTones[order.status]}>
                    {orderStatusLabels[order.status]}
                  </StatusBadge>
                  <span className="text-muted-foreground">
                    {dayFormat.format(new Date(order.finishedAt ?? order.openedAt))}
                  </span>
                </p>
              ) : null}
              <div className="flex flex-wrap items-center gap-2">
                {order ? (
                  <Button variant="outline" size="sm" asChild>
                    <Link href={routes.serviceOrder(order.id)}>
                      <ExternalLinkIcon />
                      Abrir orden
                    </Link>
                  </Button>
                ) : null}
                {canStartOrder && onOpenOrder ? (
                  <Button
                    variant={isCurrent ? 'default' : 'outline'}
                    size="sm"
                    disabled={isSaving}
                    onClick={() => {
                      onOpenOrder(stage);
                    }}
                  >
                    <PlusIcon />
                    Abrir orden de la etapa
                  </Button>
                ) : null}
                {canStartOrder && onLinkOrder ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={isSaving}
                    onClick={() => {
                      onLinkOrder(stage);
                    }}
                  >
                    <LinkIcon />
                    Vincular una
                  </Button>
                ) : null}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** The round mark at the left of a stage: a check when done, its number otherwise. */
function StageMark({
  stage,
  number,
  isCurrent,
}: {
  stage: RepairStage;
  number: number;
  isCurrent: boolean;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'mt-0.5 flex size-7 items-center justify-center rounded-full border text-xs font-semibold',
        stage.state === 'done' && 'bg-success border-success text-success-foreground',
        stage.isSkipped && 'bg-muted text-muted-foreground',
        isCurrent && 'bg-primary border-primary text-primary-foreground',
        stage.state !== 'done' && !stage.isSkipped && !isCurrent && 'text-muted-foreground'
      )}
    >
      {stage.state === 'done' ? (
        <CheckIcon className="size-4" strokeWidth={3} />
      ) : stage.isSkipped ? (
        <MinusIcon className="size-4" />
      ) : (
        number
      )}
    </span>
  );
}
