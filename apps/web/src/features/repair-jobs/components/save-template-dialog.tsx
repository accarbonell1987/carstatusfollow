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
  FieldDescription,
  FieldError,
  FieldLabel,
} from '@core/ui';
import { SaveIcon, XIcon } from 'lucide-react';
import type { SyntheticEvent } from 'react';

import { validateSaveTemplateForm } from '../repair-jobs.types';

import { useSubmitAttempt } from '@/shared';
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
  const { errors, submit } = useSubmitAttempt(open, validateSaveTemplateForm({ name, stageCount }));
  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    submit(event.currentTarget, onSubmit, {
      name: 'template-from-repair-name',
      stageCount: 'template-from-repair-stages',
    });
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
        <form noValidate onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Guardar como plantilla</DialogTitle>
            <DialogDescription>
              Se guardan las {stageCount} {stageCount === 1 ? 'etapa' : 'etapas'} con sus notas y
              montos estimados, sin fechas ni órdenes. Las salteadas quedan afuera.
            </DialogDescription>
          </DialogHeader>
          <Field className="py-4">
            <FieldLabel htmlFor="template-from-repair-name" required>
              Nombre de la plantilla
            </FieldLabel>
            <DictatedInput
              id="template-from-repair-name"
              aria-invalid={!!errors.name}
              value={name}
              maxLength={200}
              onChange={(value) => {
                onNameChange(value);
              }}
            />
            <FieldDescription>Máximo 200 caracteres ({name.length}/200).</FieldDescription>
            <FieldError>{errors.name}</FieldError>
          </Field>
          <div id="template-from-repair-stages" tabIndex={-1} aria-invalid={!!errors.stageCount}>
            <FieldError>{errors.stageCount}</FieldError>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
              <XIcon />
              Cancelar
            </Button>
            <Button type="submit" disabled={isSaving}>
              <SaveIcon />
              {isSaving ? 'Guardando…' : 'Guardar plantilla'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
