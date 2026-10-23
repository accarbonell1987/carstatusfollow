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

const circleClasses: Record<OrderStage['state'], string> = {
  done: 'bg-muted text-muted-foreground',
  current: 'border-primary text-primary bg-background ring-primary/15 border-2 ring-4',
  skipped: 'text-muted-foreground/60 border-muted-foreground/40 border border-dashed',
  upcoming: 'text-muted-foreground/60 border-border border',
};

/** The five stages of a visit, wide: each one with the day it was reached. */
export function OrderStepper({ stages }: OrderStepperProps) {
  if (stages.isCancelled) {
    return <CancelledNotice cancelledAt={stages.cancelledAt} />;
  }

  return (
    <ol className="grid grid-cols-5">
      {stages.stages.map((stage, index) => {
        const meta = describeMeta(stage);
        const isLast = index === stages.stages.length - 1;
        const isLineDashed = stage.state === 'skipped';
        return (
          <li
            key={stage.status}
            className="flex min-w-0 flex-col gap-2"
            aria-current={stage.state === 'current' ? 'step' : undefined}
          >
            <div className="flex items-center">
              <span
                className={cn(
                  'flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-medium',
                  circleClasses[stage.state]
                )}
              >
                {stage.state === 'done' ? <CheckIcon className="size-4" /> : null}
                {stage.state === 'skipped' ? <MinusIcon className="size-4" /> : null}
                {stage.state === 'current' || stage.state === 'upcoming' ? index + 1 : null}
              </span>
              {isLast ? null : (
                <span
                  className={cn(
                    'mx-2 flex-1 border-t',
                    isLineDashed ? 'border-muted-foreground/40 border-dashed' : 'border-border'
                  )}
                  aria-hidden
                />
              )}
            </div>
            <div className="flex min-w-0 flex-col pr-2">
              <span
                className={cn(
                  'truncate text-sm',
                  stage.state === 'current' && 'text-primary font-medium',
                  stage.state === 'done' && 'text-foreground',
                  (stage.state === 'skipped' || stage.state === 'upcoming') &&
                    'text-muted-foreground'
                )}
              >
                {stage.label}
              </span>
              {meta ? <span className="text-muted-foreground truncate text-xs">{meta}</span> : null}
            </div>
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
            className={cn(
              'h-1.5 flex-1 rounded-full',
              stage.state === 'current' && 'bg-primary',
              stage.state === 'done' && 'bg-muted-foreground/40',
              stage.state === 'skipped' && 'bg-muted-foreground/15',
              stage.state === 'upcoming' && 'bg-muted'
            )}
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
