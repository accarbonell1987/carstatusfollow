'use client';

import {
  CardContent,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@core/ui';

import { languageProviderName } from '../assistant-overview';
import { usagePeriods, type UsagePeriod } from '../hooks';
import { assistantTaskLabels, correctableFieldLabels } from '../shop-settings.constants';

import { CollapsibleCard } from '@/shared/components';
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

/** Each task's calls with each model, and their tokens, the most used first. */
function UsageByTask({ usage }: { usage: AssistantUsage }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium">Por tarea y modelo</p>
      <div className="overflow-x-auto rounded-md border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-muted-foreground text-left text-xs">
            <tr>
              <th className="px-3 py-2 font-medium">Tarea</th>
              <th className="px-3 py-2 font-medium">IA</th>
              <th className="px-3 py-2 text-right font-medium">Usos</th>
              <th className="px-3 py-2 text-right font-medium">Tokens</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {usage.byTask.map((entry) => (
              <tr key={`${entry.task}-${entry.model}`}>
                <td className="px-3 py-2">{assistantTaskLabels[entry.task]}</td>
                <td className="px-3 py-2">
                  {entry.provider === null ? null : `${languageProviderName(entry.provider)} · `}
                  <span className="text-muted-foreground">{entry.model}</span>
                </td>
                <td className="px-3 py-2 text-right tabular-nums">
                  {numberFormat.format(entry.runs)}
                </td>
                <td className="px-3 py-2 text-right tabular-nums">
                  {numberFormat.format(
                    entry.tokens.input + entry.tokens.cacheRead + entry.tokens.output
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** How the reception's drafts went: how many became orders, untouched, and what gets corrected. */
function ReceptionQuality({ usage }: { usage: AssistantUsage }) {
  return (
    <>
      <p className="-mb-2 text-sm font-medium">Recepciones</p>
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
        <p className="text-sm font-medium">Lo que más se corrige en las recepciones</p>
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
    </>
  );
}

/**
 * The owner's view of the assistant: how much each task used each AI, how often the person
 * opens the order without touching the reception's draft, and what they correct most.
 */
export function AssistantUsageCard({
  usage,
  days,
  isLoading,
  onDaysChange,
}: AssistantUsageCardProps) {
  return (
    <CollapsibleCard
      id="assistant-usage"
      className="scroll-mt-20"
      title="Uso del asistente"
      description="Cuánto usó cada tarea a cada IA. Cada orden abierta desde un borrador se compara con lo que propuso el asistente, 15 minutos después de abrirla: lo que se corrige le enseña cómo trabaja el taller."
      summary={
        usage
          ? `${numberFormat.format(usage.byTask.reduce((total, entry) => total + entry.runs, 0))} usos en ${String(days)} días`
          : null
      }
      actions={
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
      }
    >
      <CardContent className="flex flex-col gap-4">
        {!usage ? (
          <p className="text-muted-foreground text-sm">{isLoading ? 'Cargando…' : '—'}</p>
        ) : usage.byTask.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            Todavía no se usó el asistente en este período.
          </p>
        ) : (
          <>
            <UsageByTask usage={usage} />
            {usage.drafts > 0 ? <ReceptionQuality usage={usage} /> : null}
            <p className="text-muted-foreground text-xs">
              {`En total: ${numberFormat.format(usage.tokens.input)} tokens de entrada (más ${numberFormat.format(usage.tokens.cacheRead)} leídos de la caché, más baratos) y ${numberFormat.format(usage.tokens.output)} de salida. Cada IA los cobra en la cuenta del taller. El dictado y la voz no cuentan acá: se cobran por minuto o por texto en la cuenta de OpenAI.`}
            </p>
          </>
        )}
      </CardContent>
    </CollapsibleCard>
  );
}
