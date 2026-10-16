import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@core/ui';
import { ClipboardPlusIcon, MoreHorizontalIcon } from 'lucide-react';

import type { RepairStage } from '../repair-jobs.types';

interface StageActionsProps {
  stage: RepairStage;
  isFirst: boolean;
  isLast: boolean;
  isSaving: boolean;
  /** Unlinking an order is the owner's call, like deleting. */
  canUnlink: boolean;
  onOpenOrder: () => void;
  onEdit: () => void;
  onMove: (offset: -1 | 1) => void;
  onToggleSkip: () => void;
  onUnlink: () => void;
  onDelete: () => void;
}

/** What the shop can do with one stage: start its order, or change the plan around it. */
export function StageActions({
  stage,
  isFirst,
  isLast,
  isSaving,
  canUnlink,
  onOpenOrder,
  onEdit,
  onMove,
  onToggleSkip,
  onUnlink,
  onDelete,
}: StageActionsProps) {
  const hasOrder = stage.order !== null;
  return (
    <div className="flex items-center gap-1">
      {!hasOrder && !stage.isSkipped ? (
        <Button variant="outline" size="sm" onClick={onOpenOrder} disabled={isSaving}>
          <ClipboardPlusIcon />
          Abrir orden
        </Button>
      ) : null}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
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
    </div>
  );
}
