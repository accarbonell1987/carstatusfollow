import { Badge, CardContent } from '@core/ui';

import type { AssistantTaskRow, AssistantTaskStatus } from '../assistant-overview';

import { CollapsibleCard } from '@/shared/components';

interface AssistantTasksCardProps {
  rows: readonly AssistantTaskRow[];
}

const STATUS_BADGES: Record<
  AssistantTaskStatus,
  { label: string; variant: 'default' | 'outline' | 'secondary' }
> = {
  ready: { label: 'Lista', variant: 'default' },
  off: { label: 'No disponible', variant: 'outline' },
  phone: { label: 'En el celular', variant: 'secondary' },
};

/** One row per task of the assistant: which AI does it, with which model, and whether it works. */
export function AssistantTasksCard({ rows }: AssistantTasksCardProps) {
  return (
    <CollapsibleCard
      title="Qué hace cada tarea"
      description="Viene incluido en el plan: no hay claves que cargar ni modelos que elegir."
      summary={`${String(rows.filter((row) => row.status !== 'off').length)} de ${String(rows.length)} tareas listas`}
    >
      <CardContent className="flex flex-col divide-y p-0">
        {rows.map((row) => {
          const badge = STATUS_BADGES[row.status];
          return (
            <div key={row.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-6 py-4">
              <div className="flex min-w-0 flex-1 basis-56 flex-col gap-0.5">
                <span className="text-sm font-medium">{row.title}</span>
                <span className="text-muted-foreground text-sm">{row.uses}</span>
              </div>
              <span className="min-w-0 flex-1 basis-40 text-sm">
                {row.provider}
                {row.detail === null ? null : (
                  <span className="text-muted-foreground">{` · ${row.detail}`}</span>
                )}
              </span>
              <Badge variant={badge.variant} className="ml-auto shrink-0">
                {badge.label}
              </Badge>
            </div>
          );
        })}
      </CardContent>
    </CollapsibleCard>
  );
}
