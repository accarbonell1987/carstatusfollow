import { Button } from '@core/ui';
import { LinkIcon, PlusIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import type { RepairStage } from '../repair-jobs.types';

interface StageOrderButtonsProps {
  stage: RepairStage;
  isCurrent: boolean;
  isSaving: boolean;
  onOpenOrder: (stage: RepairStage) => void;
  onLinkOrder: (stage: RepairStage) => void;
  /** The ⋯ menu of the stage, built by the page. */
  menu: ReactNode;
}

/** What the shop does with a stage on the timeline: open or link its order, and the ⋯ menu. */
export function StageOrderButtons({
  stage,
  isCurrent,
  isSaving,
  onOpenOrder,
  onLinkOrder,
  menu,
}: StageOrderButtonsProps) {
  const canStartOrder = stage.order === null && !stage.isSkipped;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {canStartOrder ? (
        <>
          <Button
            variant={isCurrent ? 'default' : 'outline'}
            size="sm"
            disabled={isSaving}
            onClick={() => {
              onOpenOrder(stage);
            }}
          >
            <PlusIcon />
            Abrir orden de la etapa
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={isSaving}
            onClick={() => {
              onLinkOrder(stage);
            }}
          >
            <LinkIcon />
            Vincular una
          </Button>
        </>
      ) : null}
      {menu}
    </div>
  );
}
