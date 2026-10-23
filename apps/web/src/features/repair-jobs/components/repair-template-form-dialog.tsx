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
  FieldGroup,
  FieldLabel,
  Input,
  Textarea,
} from '@core/ui';
import { SaveIcon, XIcon } from 'lucide-react';
import type { SyntheticEvent } from 'react';

import { isTemplateFormComplete, type RepairTemplateFormData } from '../repair-jobs.types';

import { StageListEditor } from './stage-list-editor';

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
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{isEditing ? 'Editar plantilla' : 'Nueva plantilla'}</DialogTitle>
            <DialogDescription>
              Las etapas con las que arranca una reparación de este tipo. Los cambios no tocan las
              reparaciones que ya abriste.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup className="py-4">
            <Field>
              <FieldLabel htmlFor="template-name">Nombre</FieldLabel>
              <Input
                id="template-name"
                value={formData.name}
                maxLength={200}
                placeholder="Cigüeñal fundido"
                onChange={(event) => {
                  onFormChange({ ...formData, name: event.target.value });
                }}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="template-summary">Explicación para el cliente</FieldLabel>
              <Textarea
                id="template-summary"
                rows={2}
                value={formData.summary}
                placeholder="Hay que desarmar el motor, rectificar el cigüeñal y volver a armarlo."
                onChange={(event) => {
                  onFormChange({ ...formData, summary: event.target.value });
                }}
              />
            </Field>
            <StageListEditor
              stages={formData.stages}
              currency={currency}
              onChange={(stages) => {
                onFormChange({ ...formData, stages });
              }}
            />
          </FieldGroup>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
              <XIcon />
              Cancelar
            </Button>
            <Button type="submit" disabled={isSaving || !isTemplateFormComplete(formData)}>
              <SaveIcon />
              {isSaving ? 'Guardando…' : 'Guardar plantilla'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
