import { Badge, cn } from '@core/ui';
import { CheckIcon, ExternalLinkIcon } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { formatMoney } from '../money';
import { formatCalendarDate, isStageActive, isStageLate, stageStateLabels } from '../repairs';

import type { RepairStage, RepairStageState } from '@/types/entities';

/**
 * How each state draws its dot, title and the line down to the next stage. Done stages are
 * solid, the one being worked on is a ring, and what is ahead stays quiet.
 */
const stateStyles: Record<RepairStageState, { dot: string; title: string; line: string }> = {
  done: {
    dot: 'bg-primary border-primary text-primary-foreground',
    title: 'text-foreground',
    line: 'bg-primary/40',
  },
  in_progress: {
    dot: 'bg-background border-primary ring-primary/20 ring-4',
    title: 'text-primary',
    line: 'bg-border',
  },
  waiting_parts: {
    dot: 'bg-background border-warning ring-warning/20 ring-4',
    title: 'text-primary',
    line: 'bg-border',
  },
  pending: {
    dot: 'bg-muted border-border',
    title: 'text-muted-foreground',
    line: 'bg-border',
  },
  skipped: {
    dot: 'bg-muted border-border',
    title: 'text-muted-foreground line-through',
    line: 'bg-border',
  },
};

interface StageTimelineProps {
  stages: RepairStage[];
  /** The first stage still ahead, drawn as the one in progress even before its order starts. */
  currentStageId: string | null;
  /** Today as a calendar day, to flag stages past their estimated day. */
  today: string;
  /** Shown with each stage when given; the portal leaves amounts out when the shop says so. */
  currency?: string | undefined;
  /** Where a stage's order opens; without it the order number is plain text. */
  orderHref?: ((orderId: string) => string) | undefined;
  /** Whether a late stage says so; the shop wants to know, the customer reads the date. */
  isLateShown?: boolean | undefined;
  /** Buttons for one stage, such as opening its order or a menu, built by the page. */
  renderActions?: ((stage: RepairStage) => ReactNode) | undefined;
}

/** The stages of a repair top to bottom, the way build logs show milestones. */
export function StageTimeline({
  stages,
  currentStageId,
  today,
  currency,
  orderHref,
  isLateShown = false,
  renderActions,
}: StageTimelineProps) {
  return (
    <ol aria-label="Etapas de la reparación">
      {stages.map((stage, index) => {
        const isCurrent = stage.id === currentStageId;
        // The next stage reads as started: it is what the shop is on, order or not.
        const state: RepairStageState =
          isCurrent && stage.state === 'pending' ? 'in_progress' : stage.state;
        const style = stateStyles[state];
        const isLast = index === stages.length - 1;
        const date = stage.state === 'done' ? stage.order?.finishedAt : null;
        const amount =
          stage.order && stage.order.status !== 'cancelled'
            ? stage.order.total
            : stage.estimatedAmount;

        return (
          <li
            key={stage.id}
            className="grid grid-cols-[1.5rem_1fr] gap-3"
            aria-current={isCurrent ? 'step' : undefined}
          >
            <div className="flex flex-col items-center">
              <span
                className={cn(
                  'mt-0.5 flex size-4 items-center justify-center rounded-full border-2',
                  style.dot
                )}
              >
                {stage.state === 'done' ? <CheckIcon className="size-2.5" strokeWidth={4} /> : null}
              </span>
              {isLast ? null : <span className={cn('my-1 w-0.5 flex-1', style.line)} />}
            </div>
            <div className={cn('flex min-w-0 flex-col gap-1', isLast ? 'pb-1' : 'pb-6')}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <h3 className={cn('text-sm font-bold tracking-wide uppercase', style.title)}>
                  {stage.title}
                </h3>
                <span className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
                  {describeWhen(stage, state, date ?? null)}
                </span>
              </div>
              {stage.customerNote ? (
                <p className="text-muted-foreground text-sm">{stage.customerNote}</p>
              ) : null}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {isStageActive(state) || stage.state === 'skipped' ? (
                  <Tag tone={state === 'waiting_parts' ? 'warning' : 'accent'}>
                    {stageStateLabels[state]}
                  </Tag>
                ) : null}
                {isLateShown && isStageLate(stage, today) ? (
                  <Tag tone="danger">Atrasada</Tag>
                ) : null}
                {stage.isExternal ? <Tag tone="muted">Afuera del taller</Tag> : null}
                {stage.order ? (
                  orderHref ? (
                    <Link
                      href={orderHref(stage.order.id)}
                      className="text-primary inline-flex items-center gap-1 text-xs font-medium hover:underline"
                    >
                      Orden #{stage.order.number}
                      <ExternalLinkIcon className="size-3" />
                    </Link>
                  ) : (
                    <Tag tone="muted">Orden #{stage.order.number}</Tag>
                  )
                ) : null}
                {currency && amount !== null ? (
                  <Tag tone="accent">
                    {stage.order ? '' : '~'}
                    {formatMoney(amount, currency)}
                  </Tag>
                ) : null}
              </div>
              {renderActions ? <div className="pt-1">{renderActions(stage)}</div> : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** The day a stage closed, or the day it is expected; "En curso" when there is neither. */
function describeWhen(stage: RepairStage, state: RepairStageState, finishedAt: string | null) {
  if (finishedAt) {
    return formatInstant(finishedAt);
  }
  if (stage.state === 'skipped') {
    return '';
  }
  if (stage.estimatedEndDate) {
    return `Est. ${formatCalendarDate(stage.estimatedEndDate)}`;
  }
  return isStageActive(state) ? 'En curso' : '';
}

const instantFormat = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short' });

function formatInstant(instant: string): string {
  return instantFormat.format(new Date(instant));
}

const tagTones = {
  accent: 'bg-primary/10 text-primary',
  warning: 'bg-warning/15 text-warning-foreground dark:text-warning',
  danger: 'bg-destructive/10 text-destructive',
  muted: 'bg-muted text-muted-foreground',
} as const;

/** A small uppercase label under a stage, like the tags on a build log milestone. */
function Tag({ tone, children }: { tone: keyof typeof tagTones; children: ReactNode }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        'rounded-sm border-transparent px-1.5 py-0.5 text-[0.65rem] font-semibold tracking-wider uppercase shadow-none',
        tagTones[tone]
      )}
    >
      {children}
    </Badge>
  );
}
