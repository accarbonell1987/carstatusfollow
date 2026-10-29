import { Badge, Card, CardDescription, CardHeader, CardTitle } from '@core/ui';

import type { AiCreditAllowance, AssistantUsage } from '@/types/entities';

interface AssistantOverviewCardProps {
  isOn: boolean;
  /** Missing for anyone but the owner, or before the first count. */
  usage: AssistantUsage | null;
  days: number;
  /** The month's AI credits; missing until the plan answers. */
  credits: AiCreditAllowance | null;
}

const numberFormat = new Intl.NumberFormat('es-PY');

/** The assistant at a glance: whether it works, the month's credits and how much it was used. */
export function AssistantOverviewCard({ isOn, usage, days, credits }: AssistantOverviewCardProps) {
  const calls = usage?.byTask.reduce((total, entry) => total + entry.runs, 0) ?? 0;

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex min-w-0 flex-1 basis-72 flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <CardTitle>Asistente de recepción</CardTitle>
            <Badge variant={isOn ? 'default' : 'outline'}>{isOn ? 'Prendido' : 'Apagado'}</Badge>
          </div>
          <CardDescription>
            {isOn
              ? 'Escucha el relato, completa la recepción y resume el historial. Viene incluido en el plan: una recepción gasta 3 créditos, un diagnóstico o una respuesta del chat 1, y los resúmenes y las preguntas al historial no gastan.'
              : 'El asistente no está disponible por ahora. Ya lo estamos revisando.'}
          </CardDescription>
        </div>
        {usage || credits ? (
          <div className="flex items-end gap-6">
            {credits ? (
              <div>
                <p className="text-xl font-semibold tabular-nums">
                  {credits.limit === null
                    ? numberFormat.format(credits.used)
                    : `${numberFormat.format(credits.used)} de ${numberFormat.format(credits.limit)}`}
                </p>
                <p className="text-muted-foreground text-xs">créditos este mes</p>
              </div>
            ) : null}
            {usage ? (
              <>
                <div>
                  <p className="text-xl font-semibold tabular-nums">{numberFormat.format(calls)}</p>
                  <p className="text-muted-foreground text-xs">{`usos en ${String(days)} días`}</p>
                </div>
                <a
                  href="#assistant-usage"
                  className="text-sm font-medium underline-offset-4 hover:underline"
                >
                  Ver uso
                </a>
              </>
            ) : null}
          </div>
        ) : null}
      </CardHeader>
    </Card>
  );
}
