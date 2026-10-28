'use client';

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FieldLabel,
} from '@core/ui';
import { SaveIcon, XIcon } from 'lucide-react';
import type { SyntheticEvent } from 'react';

import { DictatedInput } from '@/shared/components';

interface SaveTemplateDialogProps {
  open: boolean;
  name: string;
  /** Stages that go into the template: the skipped ones stay out. */
  stageCount: number;
  isSaving: boolean;
  onNameChange: (name: string) => void;
  onSubmit: () => void;
  onClose: () => void;
}

/** Saves this repair's stages as a template, to start the next one like it in a click. */
export function SaveTemplateDialog({
  open,
  name,
  stageCount,
  isSaving,
  onNameChange,
  onSubmit,
  onClose,
}: SaveTemplateDialogProps) {
  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Guardar como plantilla</DialogTitle>
            <DialogDescription>
              Se guardan las {stageCount} {stageCount === 1 ? 'etapa' : 'etapas'} con sus notas y
              montos estimados, sin fechas ni órdenes. Las salteadas quedan afuera.
            </DialogDescription>
          </DialogHeader>
          <Field className="py-4">
            <FieldLabel htmlFor="template-from-repair-name">Nombre de la plantilla</FieldLabel>
            <DictatedInput
              id="template-from-repair-name"
              value={name}
              maxLength={200}
              onChange={(value) => {
                onNameChange(value);
              }}
            />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
              <XIcon />
              Cancelar
            </Button>
            <Button type="submit" disabled={isSaving || name.trim() === '' || stageCount === 0}>
              <SaveIcon />
              {isSaving ? 'Guardando…' : 'Guardar plantilla'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
