import { cn } from '@core/ui';
import { BanIcon, CheckIcon, MinusIcon } from 'lucide-react';

import { formatStageDate, type OrderStage, type OrderStages } from '../order-stages';

interface OrderStepperProps {
  stages: OrderStages;
}

function describeMeta(stage: OrderStage): string | null {
  if (stage.state === 'skipped') {
    return 'No hizo falta';
  }
  if (stage.reachedAt) {
    return formatStageDate(stage.reachedAt);
  }
  return stage.isNext ? 'Próximo paso' : null;
}

/** What a cancelled order shows where the stepper would be: it never reached the end. */
function CancelledNotice({ cancelledAt }: { cancelledAt: string | null }) {
  return (
    <div className="bg-muted text-foreground flex items-center gap-3 rounded-lg p-3 text-sm">
      <BanIcon className="text-muted-foreground size-4 shrink-0" />
      <span>
        <span className="font-medium">Orden cancelada</span>
        {cancelledAt ? (
          <span className="text-muted-foreground"> · {formatStageDate(cancelledAt)}</span>
        ) : null}
      </span>
    </div>
  );
}

const barClasses: Record<OrderStage['state'], string> = {
  done: 'bg-success',
  current: 'bg-primary',
  skipped: 'bg-muted-foreground/15',
  upcoming: 'bg-muted',
};

/**
 * The stages of a visit, wide: a segment each, coloured as far as the order got, with its
 * name and the day it was reached underneath.
 */
export function OrderStepper({ stages }: OrderStepperProps) {
  if (stages.isCancelled) {
    return <CancelledNotice cancelledAt={stages.cancelledAt} />;
  }

  return (
    <ol
      className="grid gap-1.5"
      style={{ gridTemplateColumns: `repeat(${String(stages.stages.length)}, minmax(0, 1fr))` }}
    >
      {stages.stages.map((stage) => {
        const meta = describeMeta(stage);
        return (
          <li
            key={stage.status}
            className="flex min-w-0 flex-col gap-1.5"
            aria-current={stage.state === 'current' ? 'step' : undefined}
          >
            <span className={cn('h-1.5 rounded-full', barClasses[stage.state])} aria-hidden />
            <span className="flex min-w-0 flex-col">
              <span
                className={cn(
                  'flex items-center gap-1 truncate text-xs',
                  stage.state === 'current' && 'text-primary font-semibold',
                  stage.state === 'done' && 'text-foreground font-medium',
                  (stage.state === 'skipped' || stage.state === 'upcoming') &&
                    'text-muted-foreground'
                )}
              >
                {stage.state === 'done' ? <CheckIcon className="size-3 shrink-0" /> : null}
                {stage.state === 'skipped' ? <MinusIcon className="size-3 shrink-0" /> : null}
                <span className="truncate">{stage.label}</span>
              </span>
              {meta ? (
                <span className="text-muted-foreground truncate text-[11px]">{meta}</span>
              ) : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** The same stages on a phone: five segments and the name of the one the order is in. */
export function OrderProgressBar({ stages }: OrderStepperProps) {
  if (stages.isCancelled) {
    return <CancelledNotice cancelledAt={stages.cancelledAt} />;
  }
  const current = stages.stages[stages.currentIndex];
  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-1" aria-hidden>
        {stages.stages.map((stage) => (
          <span
            key={stage.status}
            className={cn('h-1.5 flex-1 rounded-full', barClasses[stage.state])}
          />
        ))}
      </div>
      <p className="text-sm">
        <span className="text-primary font-medium">{current?.label}</span>
        <span className="text-muted-foreground">
          {' '}
          · Paso {String(stages.currentIndex + 1)} de {String(stages.stages.length)}
        </span>
      </p>
    </div>
  );
}
