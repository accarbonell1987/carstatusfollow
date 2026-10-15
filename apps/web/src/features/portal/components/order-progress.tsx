import { cn } from '@core/ui';
import { CheckIcon } from 'lucide-react';

import { progressSteps } from '../portal.constants';
import { progressStepOf, type ServiceOrderStatus } from '../portal.types';

/** Received → in repair → ready, with waiting for parts called out under the repair step. */
export function OrderProgress({ status }: { status: ServiceOrderStatus }) {
  const currentStep = progressStepOf(status);

  return (
    <ol className="grid grid-cols-3 gap-2" aria-label="Estado de la visita">
      {progressSteps.map((label, index) => {
        const isDone = index < currentStep || (index === currentStep && index === 2);
        const isCurrent = index === currentStep && !isDone;
        return (
          <li
            key={label}
            className="flex flex-col gap-2"
            aria-current={isCurrent ? 'step' : undefined}
          >
            <div
              className={cn(
                'h-1.5 rounded-full',
                isDone || isCurrent ? 'bg-primary' : 'bg-muted',
                isCurrent && 'animate-pulse'
              )}
            />
            <span
              className={cn(
                'flex items-center gap-1 text-xs',
                isDone || isCurrent ? 'text-foreground font-medium' : 'text-muted-foreground'
              )}
            >
              {isDone ? <CheckIcon className="h-3 w-3" /> : null}
              {label}
            </span>
            {isCurrent && status === 'waiting_parts' ? (
              <span className="text-muted-foreground text-xs">Esperando repuestos</span>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
