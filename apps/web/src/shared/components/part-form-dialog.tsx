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
  FieldError,
  Input,
} from '@core/ui';
import { SaveIcon, XIcon } from 'lucide-react';
import type { SyntheticEvent } from 'react';

import { validatePartForm, type PartFormData } from '../catalog-forms';

import { DictatedInput } from './dictated-input';
import { MoneyInput } from './number-input';

import { useSubmitAttempt } from '@/shared';

interface PartFormDialogProps {
  open: boolean;
  isEditing: boolean;
  formData: PartFormData;
  isSaving: boolean;
  /** The shop's currency: the price field's decimals and symbol. */
  currency: string;
  onFormChange: (formData: PartFormData) => void;
  onSubmit: () => void;
  onClose: () => void;
}

export function PartFormDialog({
  open,
  isEditing,
  formData,
  isSaving,
  currency,
  onFormChange,
  onSubmit,
  onClose,
}: PartFormDialogProps) {
  const { errors, submit } = useSubmitAttempt(open, validatePartForm(formData));
  const setField = <K extends keyof PartFormData>(key: K, value: PartFormData[K]) => {
    onFormChange({ ...formData, [key]: value });
  };

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    submit(event.currentTarget, onSubmit, { name: 'part-name', unitPrice: 'part-price' });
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
        <form noValidate onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{isEditing ? 'Editar repuesto' : 'Nuevo repuesto'}</DialogTitle>
            <DialogDescription>
              El precio es una referencia: cada orden guarda el suyo. No se lleva stock.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup className="py-4">
            <Field>
              <FieldLabel htmlFor="part-name" required>
                Nombre
              </FieldLabel>
              <DictatedInput
                id="part-name"
                aria-invalid={!!errors.name}
                value={formData.name}
                onChange={(value) => {
                  setField('name', value);
                }}
                placeholder="Filtro de aceite"
                required
                autoFocus
              />
              <FieldError>{errors.name}</FieldError>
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
                <DictatedInput
                  id="part-brand"
                  value={formData.brand}
                  onChange={(value) => {
                    setField('brand', value);
                  }}
                />
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="part-price">Precio</FieldLabel>
              <MoneyInput
                id="part-price"
                aria-invalid={!!errors.unitPrice}
                currency={currency}
                value={formData.unitPrice}
                onChange={(value) => {
                  setField('unitPrice', value);
                }}
                placeholder="0"
              />
              <FieldError>{errors.unitPrice}</FieldError>
            </Field>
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
      </DialogContent>
    </Dialog>
  );
}
