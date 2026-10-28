import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@core/ui';

import type { AssistantKeyRow, AssistantPanel } from '../assistant-overview';

interface AssistantKeysCardProps {
  rows: readonly AssistantKeyRow[];
  onEdit: (panel: AssistantPanel) => void;
}

/** The shop's accounts: each key loaded once, and the tasks that use it. */
export function AssistantKeysCard({ rows, onEdit }: AssistantKeysCardProps) {
  return (
    <Card>
      <CardHeader className="gap-2">
        <CardTitle>Claves del taller</CardTitle>
        <CardDescription>
          Cada IA cobra en la cuenta del taller. La clave se carga una vez, se guarda cifrada y la
          usan todas sus tareas.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col divide-y p-0">
        {rows.map((row) => (
          <div key={row.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-6 py-3">
            <div className="flex min-w-0 flex-1 basis-40 flex-col gap-0.5">
              <span className="text-sm font-medium">{row.name}</span>
              <span className="text-muted-foreground text-sm">
                {row.usedBy.length > 0 ? row.usedBy.join(' · ') : 'Ninguna tarea la usa'}
              </span>
            </div>
            {row.hint === null ? (
              <Badge variant="outline">Sin clave</Badge>
            ) : (
              <Badge variant="secondary">{`Termina en ${row.hint}`}</Badge>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                onEdit(row.panel);
              }}
            >
              {row.hint === null ? 'Agregar' : 'Editar'}
            </Button>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
