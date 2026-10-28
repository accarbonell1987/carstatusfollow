import { Badge, Card, CardDescription, CardHeader, CardTitle } from '@core/ui';

import type { AssistantUsage } from '@/types/entities';

interface AssistantOverviewCardProps {
  isOn: boolean;
  /** Missing for anyone but the owner, or before the first count. */
  usage: AssistantUsage | null;
  days: number;
}

const numberFormat = new Intl.NumberFormat('es-PY');

/** The assistant at a glance: whether it works and, for the owner, how much it was used. */
export function AssistantOverviewCard({ isOn, usage, days }: AssistantOverviewCardProps) {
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
              ? 'Escucha el relato, completa la recepción y resume el historial. Cada IA cobra en la cuenta del taller.'
              : 'Falta la clave de la IA que hace la recepción o los resúmenes: el dueño la carga en Claves del taller.'}
          </CardDescription>
        </div>
        {usage ? (
          <div className="flex items-end gap-6">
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
          </div>
        ) : null}
      </CardHeader>
    </Card>
  );
}
