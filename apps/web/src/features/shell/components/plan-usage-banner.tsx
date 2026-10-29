import { Button } from '@core/ui';
import { GaugeIcon } from 'lucide-react';

import { allowanceStateOf, formatCalendarDate, type AllowanceState } from '@/shared';
import type { PlanAllowance, PlanUsage } from '@/types/entities';

interface PlanUsageBannerProps {
  usage: PlanUsage;
  /** Where the plan is changed, for whoever may change it; without it, who to ask. */
  changePlanHref?: string | undefined;
}

interface Notice {
  key: string;
  state: Exclude<AllowanceState, 'ok'>;
  text: string;
}

function orderNotice(orders: PlanAllowance, resetsOn: string): string {
  return allowanceStateOf(orders) === 'spent'
    ? `El taller ya abrió las ${String(orders.limit)} órdenes de este mes que incluye su plan. Hasta el ${resetsOn} no se pueden abrir órdenes nuevas; las abiertas siguen igual.`
    : `Van ${String(orders.used)} de las ${String(orders.limit)} órdenes de este mes que incluye el plan. El ${resetsOn} vuelve a cero.`;
}

function creditNotice(credits: PlanAllowance, resetsOn: string): string {
  return allowanceStateOf(credits) === 'spent'
    ? `El taller ya usó los ${String(credits.limit)} créditos de IA de este mes. Hasta el ${resetsOn} el asistente no completa recepciones, diagnósticos ni el chat; todo se puede seguir a mano. Un pack de créditos o un plan más grande lo vuelven a prender.`
    : `Van ${String(credits.used)} de los ${String(credits.limit)} créditos de IA de este mes. El ${resetsOn} vuelve a cero.`;
}

/** The caps at 80 % or more, the spent ones first. */
function noticesOf({ orders, aiCredits }: PlanUsage): Notice[] {
  const notices: Notice[] = [];
  for (const [key, allowance, describe] of [
    ['orders', orders, orderNotice],
    ['aiCredits', aiCredits, creditNotice],
  ] as const) {
    const state = allowanceStateOf(allowance);
    if (state !== 'ok') {
      notices.push({
        key,
        state,
        text: describe(allowance, formatCalendarDate(allowance.resetsOn)),
      });
    }
  }
  return notices.sort(
    (left, right) => Number(right.state === 'spent') - Number(left.state === 'spent')
  );
}

/** Above every screen once the month's orders or AI credits reach 80 % of the plan's cap. */
export function PlanUsageBanner({ usage, changePlanHref }: PlanUsageBannerProps) {
  const notices = noticesOf(usage);
  const [first] = notices;
  if (!first) {
    return null;
  }
  const isSpent = first.state === 'spent';

  return (
    <div
      role={isSpent ? 'alert' : 'status'}
      className={
        isSpent
          ? 'bg-destructive/10 flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 text-sm'
          : 'bg-warning/10 flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 text-sm'
      }
    >
      <div className="flex flex-col gap-1">
        {notices.map((notice) => (
          <span key={notice.key} className="flex items-center gap-2">
            <GaugeIcon aria-hidden className="size-4 shrink-0" />
            {notice.text}
          </span>
        ))}
      </div>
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
