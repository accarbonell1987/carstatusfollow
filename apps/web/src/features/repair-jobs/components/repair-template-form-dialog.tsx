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
  FieldGroup,
  FieldLabel,
} from '@core/ui';
import { SaveIcon, XIcon } from 'lucide-react';
import type { SyntheticEvent } from 'react';

import { validateTemplateForm, type RepairTemplateFormData } from '../repair-jobs.types';

import { StageListEditor } from './stage-list-editor';

import { useSubmitAttempt } from '@/shared';
import { DictatedInput, DictatedTextarea } from '@/shared/components';

interface RepairTemplateFormDialogProps {
  open: boolean;
  isEditing: boolean;
  formData: RepairTemplateFormData;
  isSaving: boolean;
  /** The shop's currency: the price field's decimals and symbol. */
  currency: string;
  onFormChange: (formData: RepairTemplateFormData) => void;
  onSubmit: () => void;
  onClose: () => void;
}

/** A plan of stages to start repairs from. Repairs already open never change with it. */
export function RepairTemplateFormDialog({
  open,
  isEditing,
  formData,
  isSaving,
  currency,
  onFormChange,
  onSubmit,
  onClose,
}: RepairTemplateFormDialogProps) {
  const { errors, submit } = useSubmitAttempt(open, validateTemplateForm(formData));
  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    submit(event.currentTarget, onSubmit, { name: 'template-name', stages: 'template-stages' });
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
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <form noValidate onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{isEditing ? 'Editar plantilla' : 'Nueva plantilla'}</DialogTitle>
            <DialogDescription>
              Las etapas con las que arranca una reparación de este tipo. Los cambios no tocan las
              reparaciones que ya abriste.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup className="py-4">
            <Field>
              <FieldLabel htmlFor="template-name" required>
                Nombre
              </FieldLabel>
              <DictatedInput
                id="template-name"
                aria-invalid={!!errors.name}
                value={formData.name}
                maxLength={200}
                placeholder="Cigüeñal fundido"
                onChange={(value) => {
                  onFormChange({ ...formData, name: value });
                }}
              />
              <FieldDescription>
                Máximo 200 caracteres ({formData.name.length}/200).
              </FieldDescription>
              <FieldError>{errors.name}</FieldError>
            </Field>
            <Field>
              <FieldLabel htmlFor="template-summary">Explicación para el cliente</FieldLabel>
              <DictatedTextarea
                id="template-summary"
                rows={2}
                value={formData.summary}
                placeholder="Hay que desarmar el motor, rectificar el cigüeñal y volver a armarlo."
                onChange={(value) => {
                  onFormChange({ ...formData, summary: value });
                }}
              />
            </Field>
            <div id="template-stages" tabIndex={-1} aria-invalid={!!errors.stages}>
              <StageListEditor
                stages={formData.stages}
                currency={currency}
                onChange={(stages) => {
                  onFormChange({ ...formData, stages });
                }}
              />
              <FieldError>{errors.stages}</FieldError>
            </div>
          </FieldGroup>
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
