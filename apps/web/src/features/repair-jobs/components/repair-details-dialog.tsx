'use client';

import {
  Button,
  Checkbox,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  Input,
  Label,
} from '@core/ui';
import { SaveIcon, XIcon } from 'lucide-react';
import type { SyntheticEvent } from 'react';

import { validateRepairDetailsForm, type RepairDetailsFormData } from '../repair-jobs.types';

import { useSubmitAttempt } from '@/shared';
import { DictatedInput, DictatedTextarea } from '@/shared/components';

interface RepairDetailsDialogProps {
  formData: RepairDetailsFormData | null;
  isSaving: boolean;
  onFormChange: (formData: RepairDetailsFormData) => void;
  onSubmit: () => void;
  onClose: () => void;
}

/** The repair's own fields; stages are edited one by one from the timeline. */
export function RepairDetailsDialog({
  formData,
  isSaving,
  onFormChange,
  onSubmit,
  onClose,
}: RepairDetailsDialogProps) {
  const { errors, submit } = useSubmitAttempt(
    formData !== null,
    validateRepairDetailsForm(
      formData ?? { title: '', summary: '', estimatedEndDate: '', areCostsVisible: false }
    )
  );
  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    submit(event.currentTarget, onSubmit, { title: 'details-title' });
  };

  return (
    <Dialog
      open={formData !== null}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        {formData ? (
          <form noValidate onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>Editar reparación</DialogTitle>
            </DialogHeader>
            <FieldGroup className="py-4">
              <Field>
                <FieldLabel htmlFor="details-title" required>
                  Qué se repara
                </FieldLabel>
                <DictatedInput
                  id="details-title"
                  aria-invalid={!!errors.title}
                  value={formData.title}
                  maxLength={200}
                  onChange={(value) => {
                    onFormChange({ ...formData, title: value });
                  }}
                />
                <FieldDescription>
                  Máximo 200 caracteres ({formData.title.length}/200).
                </FieldDescription>
                <FieldError>{errors.title}</FieldError>
              </Field>
              <Field>
                <FieldLabel htmlFor="details-summary">Explicación para el cliente</FieldLabel>
                <DictatedTextarea
                  id="details-summary"
                  rows={3}
                  value={formData.summary}
                  onChange={(value) => {
                    onFormChange({ ...formData, summary: value });
                  }}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="details-end">Entrega estimada</FieldLabel>
                <Input
                  id="details-end"
                  type="date"
                  value={formData.estimatedEndDate}
                  onChange={(event) => {
                    onFormChange({ ...formData, estimatedEndDate: event.target.value });
                  }}
                />
              </Field>
              <div className="flex items-center gap-2">
                <Checkbox
                  id="details-costs-visible"
                  checked={formData.areCostsVisible}
                  onCheckedChange={(checked) => {
                    onFormChange({ ...formData, areCostsVisible: checked === true });
                  }}
                />
                <Label htmlFor="details-costs-visible">
                  Mostrarle los costos al cliente en el portal
                </Label>
              </div>
            </FieldGroup>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
                <XIcon />
                Cancelar
              </Button>
              <Button type="submit" disabled={isSaving}>
                <SaveIcon />
                {isSaving ? 'Guardando…' : 'Guardar'}
              </Button>
            </DialogFooter>
          </form>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
