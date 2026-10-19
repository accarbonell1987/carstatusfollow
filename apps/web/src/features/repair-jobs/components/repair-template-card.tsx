import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '@core/ui';
import { PencilIcon, Trash2Icon } from 'lucide-react';

import type { RepairTemplate } from '../repair-jobs.types';

import { formatMoney } from '@/shared';

interface RepairTemplateCardProps {
  template: RepairTemplate;
  currency: string;
  /** Without these the person only reads: mechanics see templates, they do not keep them. */
  onEdit?: ((template: RepairTemplate) => void) | undefined;
  onDelete?: ((template: RepairTemplate) => void) | undefined;
}

/** A template with its stages in order, the way a repair opened from it starts. */
export function RepairTemplateCard({
  template,
  currency,
  onEdit,
  onDelete,
}: RepairTemplateCardProps) {
  const estimated = template.stages.reduce((sum, stage) => sum + (stage.estimatedAmount ?? 0), 0);

  return (
    <Card className="flex flex-col">
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div className="min-w-0">
          <CardTitle className="truncate text-lg font-bold tracking-tight uppercase">
            {template.name}
          </CardTitle>
          <p className="text-muted-foreground text-sm">
            {template.stages.length} {template.stages.length === 1 ? 'etapa' : 'etapas'}
            {estimated > 0 ? ` · ${formatMoney(estimated, currency)} estimado` : ''}
          </p>
        </div>
        {onEdit || onDelete ? (
          <div className="flex shrink-0 gap-1">
            {onEdit ? (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Editar ${template.name}`}
                onClick={() => {
                  onEdit(template);
                }}
              >
                <PencilIcon />
              </Button>
            ) : null}
            {onDelete ? (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Borrar ${template.name}`}
                onClick={() => {
                  onDelete(template);
                }}
              >
                <Trash2Icon />
              </Button>
            ) : null}
          </div>
        ) : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {template.summary ? <p className="text-sm">{template.summary}</p> : null}
        <ol className="flex flex-col gap-2">
          {template.stages.map((stage, index) => (
            <li key={index} className="grid grid-cols-[1.5rem_1fr_auto] items-baseline gap-2">
              <span className="text-muted-foreground text-right text-xs tabular-nums">
                {index + 1}.
              </span>
              <span className="min-w-0 text-sm">
                {stage.title}
                {stage.isExternal ? (
                  <Badge variant="outline" className="ml-2 align-middle">
                    Afuera del taller
                  </Badge>
                ) : null}
              </span>
              <span className="text-muted-foreground text-xs tabular-nums">
                {stage.estimatedAmount === null ? '' : formatMoney(stage.estimatedAmount, currency)}
              </span>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}
