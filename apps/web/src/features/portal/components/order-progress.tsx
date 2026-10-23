import { cn } from '@core/ui';
import { CheckIcon } from 'lucide-react';

import { progressSteps } from '../portal.constants';
import { formatShortDate, progressStepOf, type ServiceOrderStatus } from '../portal.types';

interface OrderProgressProps {
  status: ServiceOrderStatus;
  /** When the visit reached each step, from `progressDatesOf`; null for a step not reached. */
  dates?: (string | null)[] | undefined;
}

/**
 * Received → in repair → ready → picked up, the same thin bar as the shop's order, with the
 * day each step happened and waiting for parts called out under the repair step.
 */
export function OrderProgress({ status, dates }: OrderProgressProps) {
  const currentStep = progressStepOf(status);
  const isDelivered = status === 'delivered';

  return (
    <ol className="grid grid-cols-4 gap-2" aria-label="Estado de la visita">
      {progressSteps.map((label, index) => {
        const isDone = index < currentStep || isDelivered;
        const isCurrent = index === currentStep && !isDone;
        const date = dates?.[index] ?? null;
        return (
          <li
            key={label}
            className="flex min-w-0 flex-col gap-1.5"
            aria-current={isCurrent ? 'step' : undefined}
          >
            <div
              className={cn(
                'h-1.5 rounded-full',
                isDone ? 'bg-success' : isCurrent ? 'bg-primary animate-pulse' : 'bg-muted'
              )}
            />
            <span
              className={cn(
                'flex items-center gap-1 text-xs',
                isCurrent
                  ? 'text-primary font-semibold'
                  : isDone
                    ? 'text-foreground font-medium'
                    : 'text-muted-foreground'
              )}
            >
              {isDone ? <CheckIcon className="size-3 shrink-0" /> : null}
              <span className="truncate">{label}</span>
            </span>
            {isCurrent && status === 'waiting_parts' ? (
              <span className="text-muted-foreground text-xs">Esperando repuestos</span>
            ) : date && (isDone || isCurrent) ? (
              <span className="text-muted-foreground text-xs">{formatShortDate(date)}</span>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
