import { Button } from '@core/ui';
import { GaugeIcon } from 'lucide-react';

import { allowanceStateOf, formatCalendarDate } from '@/shared';
import type { PlanAllowance } from '@/types/entities';

interface PlanUsageBannerProps {
  orders: PlanAllowance;
  /** Where the plan is changed, for whoever may change it; without it, who to ask. */
  changePlanHref?: string | undefined;
}

/** Above every screen once the month's orders reach 80 % of the plan's cap. */
export function PlanUsageBanner({ orders, changePlanHref }: PlanUsageBannerProps) {
  const state = allowanceStateOf(orders);
  if (state === 'ok' || orders.limit === null) {
    return null;
  }
  const resetsOn = formatCalendarDate(orders.resetsOn);
  const isSpent = state === 'spent';

  return (
    <div
      role={isSpent ? 'alert' : 'status'}
      className={
        isSpent
          ? 'bg-destructive/10 flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 text-sm'
          : 'bg-warning/10 flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 text-sm'
      }
    >
      <span className="flex items-center gap-2">
        <GaugeIcon aria-hidden className="size-4 shrink-0" />
        {isSpent
          ? `El taller ya abrió las ${String(orders.limit)} órdenes de este mes que incluye su plan. Hasta el ${resetsOn} no se pueden abrir órdenes nuevas; las abiertas siguen igual.`
          : `Van ${String(orders.used)} de las ${String(orders.limit)} órdenes de este mes que incluye el plan. El ${resetsOn} vuelve a cero.`}
      </span>
      {changePlanHref ? (
        <Button variant={isSpent ? 'default' : 'outline'} asChild>
          <a href={changePlanHref} target="_top">
            Ver planes en Corehub
          </a>
        </Button>
      ) : (
        <span className="text-muted-foreground">El plan lo cambia el dueño desde Corehub.</span>
      )}
    </div>
  );
}
