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
} from '@core/ui';
import type { SyntheticEvent } from 'react';

import { isPartFormComplete, type PartFormData } from '../parts.types';

interface PartFormDialogProps {
  open: boolean;
  isEditing: boolean;
  formData: PartFormData;
  isSaving: boolean;
  onFormChange: (formData: PartFormData) => void;
  onSubmit: () => void;
  onClose: () => void;
}

export function PartFormDialog({
  open,
  isEditing,
  formData,
  isSaving,
  onFormChange,
  onSubmit,
  onClose,
}: PartFormDialogProps) {
  const setField = <K extends keyof PartFormData>(key: K, value: PartFormData[K]) => {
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
            <DialogTitle>{isEditing ? 'Editar repuesto' : 'Nuevo repuesto'}</DialogTitle>
            <DialogDescription>
              El precio es una referencia: cada orden guarda el suyo. No se lleva stock.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup className="py-4">
            <Field>
              <FieldLabel htmlFor="part-name">Nombre</FieldLabel>
              <Input
                id="part-name"
                value={formData.name}
                onChange={(event) => {
                  setField('name', event.target.value);
                }}
                placeholder="Filtro de aceite"
                required
                autoFocus
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="part-sku">Código</FieldLabel>
                <Input
                  id="part-sku"
                  value={formData.sku}
                  onChange={(event) => {
                    setField('sku', event.target.value);
                  }}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="part-brand">Marca</FieldLabel>
                <Input
                  id="part-brand"
                  value={formData.brand}
                  onChange={(event) => {
                    setField('brand', event.target.value);
                  }}
                />
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="part-price">Precio</FieldLabel>
              <Input
                id="part-price"
                inputMode="decimal"
                value={formData.unitPrice}
                onChange={(event) => {
                  setField('unitPrice', event.target.value);
                }}
                placeholder="0"
              />
              <FieldDescription>Por ejemplo 8.500 o 8500,50.</FieldDescription>
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSaving || !isPartFormComplete(formData)}>
              {isSaving ? 'Guardando…' : 'Guardar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
