import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@core/ui';

import type { AssistantPanel, AssistantTaskRow, AssistantTaskStatus } from '../assistant-overview';

interface AssistantTasksCardProps {
  rows: readonly AssistantTaskRow[];
  /** Missing for anyone but the owner: they see who does what, nothing else. */
  onEdit?: ((panel: AssistantPanel) => void) | undefined;
}

const STATUS_BADGES: Record<
  AssistantTaskStatus,
  { label: string; variant: 'default' | 'outline' | 'secondary' }
> = {
  ready: { label: 'Lista', variant: 'default' },
  'missing-key': { label: 'Falta la clave', variant: 'outline' },
  free: { label: 'Gratis', variant: 'secondary' },
};

/** One row per task of the assistant: which AI does it, with which model, and whether it is ready. */
export function AssistantTasksCard({ rows, onEdit }: AssistantTasksCardProps) {
  return (
    <Card>
      <CardHeader className="gap-2">
        <CardTitle>Qué hace cada tarea</CardTitle>
        <CardDescription>
          {onEdit
            ? 'Tocá Cambiar para elegir otra IA, cargar su clave o probarla.'
            : 'El dueño elige qué IA hace cada tarea.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col divide-y p-0">
        {rows.map((row) => {
          const badge = STATUS_BADGES[row.status];
          return (
            <div key={row.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-6 py-4">
              <div className="flex min-w-0 flex-1 basis-56 flex-col gap-0.5">
                <span className="text-sm font-medium">{row.title}</span>
                <span className="text-muted-foreground text-sm">{row.uses}</span>
              </div>
              <span className="text-sm">
                {row.provider}
                {row.detail === null ? null : (
                  <span className="text-muted-foreground">{` · ${row.detail}`}</span>
                )}
              </span>
              <Badge variant={badge.variant}>{badge.label}</Badge>
              {onEdit ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onEdit(row.panel);
                  }}
                >
                  Cambiar
                </Button>
              ) : null}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
