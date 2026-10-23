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
  FieldGroup,
  FieldLabel,
  Input,
  Label,
  Textarea,
} from '@core/ui';
import { SaveIcon, XIcon } from 'lucide-react';
import type { SyntheticEvent } from 'react';

import type { RepairDetailsFormData } from '../repair-jobs.types';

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
  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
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
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>Editar reparación</DialogTitle>
            </DialogHeader>
            <FieldGroup className="py-4">
              <Field>
                <FieldLabel htmlFor="details-title">Qué se repara</FieldLabel>
                <Input
                  id="details-title"
                  value={formData.title}
                  maxLength={200}
                  onChange={(event) => {
                    onFormChange({ ...formData, title: event.target.value });
                  }}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="details-summary">Explicación para el cliente</FieldLabel>
                <Textarea
                  id="details-summary"
                  rows={3}
                  value={formData.summary}
                  onChange={(event) => {
                    onFormChange({ ...formData, summary: event.target.value });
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
              <Button type="submit" disabled={isSaving || formData.title.trim() === ''}>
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
