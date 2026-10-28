'use client';

import {
  Button,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@core/ui';
import { SaveIcon, XIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface AssistantPanelSheetProps {
  isOpen: boolean;
  title: string;
  description: string;
  children: ReactNode;
  onClose: () => void;
  /** Missing for a panel that only tries things out: it has nothing to save. */
  onSave?: (() => void) | undefined;
  canSave?: boolean | undefined;
  isSaving?: boolean | undefined;
}

/**
 * The side panel where one part of the assistant changes, so the tab stays one short screen.
 * Cancel drops what was typed; saving closes it.
 */
export function AssistantPanelSheet({
  isOpen,
  title,
  description,
  children,
  onClose,
  onSave,
  canSave = false,
  isSaving = false,
}: AssistantPanelSheetProps) {
  return (
    <Sheet
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-lg">
        <SheetHeader className="border-b p-6 pr-12">
          <SheetTitle>{title}</SheetTitle>
          <SheetDescription>{description}</SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
        <SheetFooter className="gap-2 border-t p-4">
          <Button variant="outline" onClick={onClose} disabled={isSaving}>
            <XIcon />
            {onSave ? 'Cancelar' : 'Cerrar'}
          </Button>
          {onSave ? (
            <Button onClick={onSave} disabled={!canSave || isSaving}>
              <SaveIcon />
              {isSaving ? 'Guardando…' : 'Guardar'}
            </Button>
          ) : null}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
