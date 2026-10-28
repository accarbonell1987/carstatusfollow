'use client';

import {
  Button,
  Checkbox,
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
  Label,
} from '@core/ui';
import { PlusIcon, XIcon } from 'lucide-react';
import type { SyntheticEvent } from 'react';

import { isStageFormComplete, type StageFormData } from '../repair-jobs.types';

import { DictatedInput, DictatedTextarea, MoneyInput } from '@/shared/components';

interface StageFormDialogProps {
  open: boolean;
  isEditing: boolean;
  formData: StageFormData;
  isSaving: boolean;
  /** The shop's currency: the price field's decimals and symbol. */
  currency: string;
  onFormChange: (formData: StageFormData) => void;
  onSubmit: () => void;
  onClose: () => void;
}

export function StageFormDialog({
  open,
  isEditing,
  formData,
  isSaving,
  currency,
  onFormChange,
  onSubmit,
  onClose,
}: StageFormDialogProps) {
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
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{isEditing ? 'Editar etapa' : 'Nueva etapa'}</DialogTitle>
            <DialogDescription>
              El título y la nota los ve el cliente en el portal. Una etapa nueva va al final.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup className="py-4">
            <Field>
              <FieldLabel htmlFor="stage-title">Título</FieldLabel>
              <DictatedInput
                id="stage-title"
                value={formData.title}
                maxLength={200}
                placeholder="Rectificado del cigüeñal"
                onChange={(value) => {
                  onFormChange({ ...formData, title: value });
                }}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="stage-note">Nota para el cliente</FieldLabel>
              <DictatedTextarea
                id="stage-note"
                rows={2}
                value={formData.customerNote}
                placeholder="El cigüeñal va a la rectificadora; tarda unos 5 días hábiles."
                onChange={(value) => {
                  onFormChange({ ...formData, customerNote: value });
                }}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="stage-amount">Monto estimado</FieldLabel>
                <MoneyInput
                  id="stage-amount"
                  currency={currency}
                  value={formData.estimatedAmount}
                  onChange={(value) => {
                    onFormChange({ ...formData, estimatedAmount: value });
                  }}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="stage-end">Fecha estimada</FieldLabel>
                <Input
                  id="stage-end"
                  type="date"
                  value={formData.estimatedEndDate}
                  onChange={(event) => {
                    onFormChange({ ...formData, estimatedEndDate: event.target.value });
                  }}
                />
              </Field>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                id="stage-external"
                checked={formData.isExternal}
                onCheckedChange={(checked) => {
                  onFormChange({ ...formData, isExternal: checked === true });
                }}
              />
              <Label htmlFor="stage-external">
                Se hace afuera del taller (tornería, rectificadora)
              </Label>
            </div>
          </FieldGroup>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
              <XIcon />
              Cancelar
            </Button>
            <Button type="submit" disabled={isSaving || !isStageFormComplete(formData)}>
              <PlusIcon />
              {isSaving ? 'Guardando…' : isEditing ? 'Guardar etapa' : 'Agregar etapa'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
