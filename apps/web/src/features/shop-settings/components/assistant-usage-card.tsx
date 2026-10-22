'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@core/ui';

import { usagePeriods, type UsagePeriod } from '../hooks';
import { correctableFieldLabels } from '../shop-settings.constants';

import type { AssistantUsage } from '@/types/entities';

interface AssistantUsageCardProps {
  usage: AssistantUsage | null;
  days: UsagePeriod;
  isLoading: boolean;
  onDaysChange: (days: UsagePeriod) => void;
}

const numberFormat = new Intl.NumberFormat('es-PY');

function percent(part: number, whole: number): string {
  return whole === 0 ? '—' : `${String(Math.round((part / whole) * 100))} %`;
}

/** "1 min 20 s" or "45 s": how long a reception took from the assistant to the order. */
function duration(seconds: number | null): string {
  if (seconds === null) {
    return '—';
  }
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return minutes === 0 ? `${String(rest)} s` : `${String(minutes)} min ${String(rest)} s`;
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-md border p-3">
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className="text-xl font-semibold tabular-nums">{value}</p>
      {hint ? <p className="text-muted-foreground text-xs">{hint}</p> : null}
    </div>
  );
}

/**
 * The owner's view of the reception assistant: how much it is used, how often the person
 * opens the order without touching the draft, and what they correct most.
 */
export function AssistantUsageCard({
  usage,
  days,
  isLoading,
  onDaysChange,
}: AssistantUsageCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <CardTitle>Uso del asistente</CardTitle>
          <CardDescription>
            Cada orden abierta desde un borrador se compara con lo que propuso el asistente, 15
            minutos después de abrirla. Lo que se corrige le enseña al asistente cómo trabaja el
            taller.
          </CardDescription>
        </div>
        <Select
          value={String(days)}
          onValueChange={(value) => {
            onDaysChange(Number(value) as UsagePeriod);
          }}
        >
          <SelectTrigger className="w-32" aria-label="Período">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {usagePeriods.map((period) => (
              <SelectItem key={period} value={String(period)}>
                {`${String(period)} días`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {!usage ? (
          <p className="text-muted-foreground text-sm">{isLoading ? 'Cargando…' : '—'}</p>
        ) : usage.drafts === 0 ? (
          <p className="text-muted-foreground text-sm">
            Todavía no hubo recepciones con IA en este período.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Stat label="Recepciones con IA" value={numberFormat.format(usage.drafts)} />
              <Stat
                label="Terminaron en orden"
                value={percent(usage.opened, usage.drafts)}
                hint={`${numberFormat.format(usage.opened)} órdenes`}
              />
              <Stat
                label="Sin cambios"
                value={percent(usage.unchanged, usage.reviewed)}
                hint={`de ${numberFormat.format(usage.reviewed)} revisadas`}
              />
              <Stat
                label="Hasta abrir la orden"
                value={duration(usage.medianSecondsToOrder)}
                hint="mitad de las veces"
              />
              <Stat label="Con nota de voz" value={numberFormat.format(usage.withVoice)} />
              <Stat label="Con fotos" value={numberFormat.format(usage.withPhotos)} />
            </div>
            <div className="flex flex-col gap-2">
              <p className="text-sm font-medium">Lo que más se corrige</p>
              {usage.corrections.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                  {usage.reviewed === 0
                    ? 'Todavía no hay órdenes revisadas.'
                    : 'Nada: las órdenes se abrieron como las propuso.'}
                </p>
              ) : (
                <ul className="flex flex-col gap-1.5">
                  {usage.corrections.map(({ field, count }) => (
                    <li key={field} className="flex items-center gap-3 text-sm">
                      <span className="w-44 shrink-0">{correctableFieldLabels[field]}</span>
                      <span className="bg-muted relative h-2 flex-1 overflow-hidden rounded-full">
                        <span
                          className="bg-primary absolute inset-y-0 left-0 rounded-full"
                          style={{ width: `${String((count / usage.reviewed) * 100)}%` }}
                        />
                      </span>
                      <span className="text-muted-foreground w-20 text-right tabular-nums">
                        {`${String(count)} de ${String(usage.reviewed)}`}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <p className="text-muted-foreground text-xs">
              {`Tokens de Claude: ${numberFormat.format(usage.tokens.input)} de entrada (más ${numberFormat.format(usage.tokens.cacheRead)} leídos de la caché, más baratos) y ${numberFormat.format(usage.tokens.output)} de salida. Se cobran en la cuenta de Anthropic del taller.`}
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
