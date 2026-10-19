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
  FieldGroup,
  FieldLabel,
  Input,
  Textarea,
} from '@core/ui';
import type { SyntheticEvent } from 'react';

import { isServiceTypeFormComplete, type ServiceTypeFormData } from '../service-types.types';

interface ServiceTypeFormDialogProps {
  open: boolean;
  isEditing: boolean;
  formData: ServiceTypeFormData;
  isSaving: boolean;
  onFormChange: (formData: ServiceTypeFormData) => void;
  onSubmit: () => void;
  onClose: () => void;
}

export function ServiceTypeFormDialog({
  open,
  isEditing,
  formData,
  isSaving,
  onFormChange,
  onSubmit,
  onClose,
}: ServiceTypeFormDialogProps) {
  const setField = <K extends keyof ServiceTypeFormData>(key: K, value: ServiceTypeFormData[K]) => {
    onFormChange({ ...formData, [key]: value });
  };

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
            <DialogTitle>{isEditing ? 'Editar servicio' : 'Nuevo servicio'}</DialogTitle>
            <DialogDescription>
              El precio es una referencia: cada orden guarda el suyo.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup className="py-4">
            <Field>
              <FieldLabel htmlFor="service-type-name">Nombre</FieldLabel>
              <Input
                id="service-type-name"
                value={formData.name}
                onChange={(event) => {
                  setField('name', event.target.value);
                }}
                placeholder="Cambio de aceite y filtro"
                required
                autoFocus
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="service-type-price">Mano de obra</FieldLabel>
              <Input
                id="service-type-price"
                inputMode="decimal"
                value={formData.defaultLaborPrice}
                onChange={(event) => {
                  setField('defaultLaborPrice', event.target.value);
                }}
                placeholder="0"
              />
              <FieldDescription>Por ejemplo 15.000 o 15000,50.</FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="service-type-description">Descripción</FieldLabel>
              <Textarea
                id="service-type-description"
                rows={3}
                value={formData.description}
                onChange={(event) => {
                  setField('description', event.target.value);
                }}
              />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSaving || !isServiceTypeFormComplete(formData)}>
              {isSaving ? 'Guardando…' : 'Guardar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
