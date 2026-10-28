import { Button, CardContent } from '@core/ui';

import type { AssistantPanel } from '../assistant-overview';

import { CollapsibleCard } from '@/shared/components';

interface ShopKnowledgeCardProps {
  instructions: string | null;
  vocabulary: string | null;
  /** A try needs the reception's AI with its key. */
  canTry: boolean;
  onEdit: (panel: AssistantPanel) => void;
}

/** What every AI reads about the shop, whichever does the task, and a try before using it. */
export function ShopKnowledgeCard({
  instructions,
  vocabulary,
  canTry,
  onEdit,
}: ShopKnowledgeCardProps) {
  const rows = [
    {
      id: 'instructions',
      title: 'Instrucciones del taller',
      preview: instructions ?? 'Sin instrucciones todavía.',
      action: 'Editar',
      panel: 'knowledge' as const,
    },
    {
      id: 'vocabulary',
      title: 'Palabras del taller',
      preview: vocabulary ?? 'Sin palabras todavía.',
      action: 'Editar',
      panel: 'knowledge' as const,
    },
    ...(canTry
      ? [
          {
            id: 'try',
            title: 'Probar con un relato',
            preview: 'Mirá qué arma la IA de la recepción, sin abrir ni guardar nada.',
            action: 'Probar',
            panel: 'try' as const,
          },
        ]
      : []),
  ];

  return (
    <CollapsibleCard
      title="Cómo trabaja el taller"
      description="Lo leen todas las IAs, elijas la que elijas."
      summary={instructions === null ? 'Sin instrucciones todavía' : 'Con instrucciones del taller'}
    >
      <CardContent className="flex flex-col divide-y p-0">
        {rows.map((row) => (
          <div key={row.id} className="flex items-center gap-4 px-6 py-3">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-sm font-medium">{row.title}</span>
              <span className="text-muted-foreground truncate text-sm">{row.preview}</span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                onEdit(row.panel);
              }}
            >
              {row.action}
            </Button>
          </div>
        ))}
      </CardContent>
    </CollapsibleCard>
  );
}
