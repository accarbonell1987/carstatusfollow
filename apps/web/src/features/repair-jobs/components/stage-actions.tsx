import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@core/ui';
import { MoreHorizontalIcon } from 'lucide-react';

import type { RepairStage } from '../repair-jobs.types';

interface StageActionsProps {
  stage: RepairStage;
  isFirst: boolean;
  isLast: boolean;
  isSaving: boolean;
  /** Unlinking an order is the owner's call, like deleting. */
  canUnlink: boolean;
  onEdit: () => void;
  onMove: (offset: -1 | 1) => void;
  onToggleSkip: () => void;
  onUnlink: () => void;
  onDelete: () => void;
}

/** The ⋯ menu of one stage: change the plan around it. */
export function StageActions({
  stage,
  isFirst,
  isLast,
  isSaving,
  canUnlink,
  onEdit,
  onMove,
  onToggleSkip,
  onUnlink,
  onDelete,
}: StageActionsProps) {
  const hasOrder = stage.order !== null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          disabled={isSaving}
          aria-label={`Más acciones de la etapa ${stage.title}`}
        >
          <MoreHorizontalIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuItem onSelect={onEdit}>Editar etapa</DropdownMenuItem>
        {!isFirst ? (
          <DropdownMenuItem
            onSelect={() => {
              onMove(-1);
            }}
          >
            Subir
          </DropdownMenuItem>
        ) : null}
        {!isLast ? (
          <DropdownMenuItem
            onSelect={() => {
              onMove(1);
            }}
          >
            Bajar
          </DropdownMenuItem>
        ) : null}
        {!hasOrder ? (
          <DropdownMenuItem onSelect={onToggleSkip}>
            {stage.isSkipped ? 'Volver a incluir' : 'Saltear etapa'}
          </DropdownMenuItem>
        ) : null}
        {hasOrder && canUnlink ? (
          <DropdownMenuItem onSelect={onUnlink}>Desvincular orden</DropdownMenuItem>
        ) : null}
        {!hasOrder ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-destructive" onSelect={onDelete}>
              Borrar etapa
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
