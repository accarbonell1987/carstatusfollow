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
} from '@core/ui';
import { SaveIcon, XIcon } from 'lucide-react';
import type { SyntheticEvent } from 'react';

import { validateServiceTypeForm, type ServiceTypeFormData } from '../catalog-forms';

import { DictatedInput } from './dictated-input';
import { DictatedTextarea } from './dictated-textarea';
import { MoneyInput } from './number-input';

import { useSubmitAttempt } from '@/shared';

interface ServiceTypeFormDialogProps {
  open: boolean;
  isEditing: boolean;
  formData: ServiceTypeFormData;
  isSaving: boolean;
  /** The shop's currency: the price field's decimals and symbol. */
  currency: string;
  onFormChange: (formData: ServiceTypeFormData) => void;
  onSubmit: () => void;
  onClose: () => void;
}

export function ServiceTypeFormDialog({
  open,
  isEditing,
  formData,
  isSaving,
  currency,
  onFormChange,
  onSubmit,
  onClose,
}: ServiceTypeFormDialogProps) {
  const { errors, submit } = useSubmitAttempt(open, validateServiceTypeForm(formData));
  const setField = <K extends keyof ServiceTypeFormData>(key: K, value: ServiceTypeFormData[K]) => {
    onFormChange({ ...formData, [key]: value });
  };

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    submit(event.currentTarget, onSubmit, {
      name: 'service-type-name',
      defaultLaborPrice: 'service-type-price',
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
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <form noValidate onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{isEditing ? 'Editar servicio' : 'Nuevo servicio'}</DialogTitle>
            <DialogDescription>
              El precio es una referencia: cada orden guarda el suyo.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup className="py-4">
            <Field>
              <FieldLabel htmlFor="service-type-name" required>
                Nombre
              </FieldLabel>
              <DictatedInput
                id="service-type-name"
                aria-invalid={!!errors.name}
                value={formData.name}
                onChange={(value) => {
                  setField('name', value);
                }}
                placeholder="Cambio de aceite y filtro"
                required
                autoFocus
              />
              <FieldError>{errors.name}</FieldError>
            </Field>
            <Field>
              <FieldLabel htmlFor="service-type-price">Mano de obra</FieldLabel>
              <MoneyInput
                id="service-type-price"
                aria-invalid={!!errors.defaultLaborPrice}
                currency={currency}
                value={formData.defaultLaborPrice}
                onChange={(value) => {
                  setField('defaultLaborPrice', value);
                }}
                placeholder="0"
              />
              <FieldError>{errors.defaultLaborPrice}</FieldError>
            </Field>
            <Field>
              <FieldLabel htmlFor="service-type-description">Descripción</FieldLabel>
              <DictatedTextarea
                id="service-type-description"
                rows={3}
                value={formData.description}
                onChange={(value) => {
                  setField('description', value);
                }}
              />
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
