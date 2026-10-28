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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
} from '@core/ui';
import { SaveIcon, XIcon } from 'lucide-react';
import type { SyntheticEvent } from 'react';

import { customerKindLabels } from '../customers.constants';
import { validateCustomerForm, type CustomerFormData } from '../customers.types';

import { useSubmitAttempt } from '@/shared';
import { DictatedInput, DictatedTextarea } from '@/shared/components';

interface CustomerFormDialogProps {
  open: boolean;
  isEditing: boolean;
  formData: CustomerFormData;
  isSaving: boolean;
  onFormChange: (formData: CustomerFormData) => void;
  onSubmit: () => void;
  onClose: () => void;
}

export function CustomerFormDialog({
  open,
  isEditing,
  formData,
  isSaving,
  onFormChange,
  onSubmit,
  onClose,
}: CustomerFormDialogProps) {
  const { errors, submit } = useSubmitAttempt(open, validateCustomerForm(formData));
  const setField = <K extends keyof CustomerFormData>(key: K, value: CustomerFormData[K]) => {
    onFormChange({ ...formData, [key]: value });
  };

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    submit(event.currentTarget, onSubmit, { name: 'customer-name' });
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
            <DialogTitle>{isEditing ? 'Editar cliente' : 'Nuevo cliente'}</DialogTitle>
            <DialogDescription>Solo el nombre es obligatorio.</DialogDescription>
          </DialogHeader>
          <FieldGroup className="py-4">
            <div className="grid gap-4 sm:grid-cols-[1fr_9rem]">
              <Field>
                <FieldLabel htmlFor="customer-name" required>
                  Nombre
                </FieldLabel>
                <DictatedInput
                  id="customer-name"
                  aria-invalid={!!errors.name}
                  value={formData.name}
                  onChange={(value) => {
                    setField('name', value);
                  }}
                  required
                  autoFocus
                />
                <FieldError>{errors.name}</FieldError>
              </Field>
              <Field>
                <FieldLabel htmlFor="customer-kind">Tipo</FieldLabel>
                <Select
                  value={formData.kind}
                  onValueChange={(value) => {
                    setField('kind', value as CustomerFormData['kind']);
                  }}
                >
                  <SelectTrigger id="customer-kind">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="person">{customerKindLabels.person}</SelectItem>
                    <SelectItem value="company">{customerKindLabels.company}</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="customer-phone">Teléfono</FieldLabel>
                <Input
                  id="customer-phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(event) => {
                    setField('phone', event.target.value);
                  }}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="customer-email">Email</FieldLabel>
                <Input
                  id="customer-email"
                  type="email"
                  value={formData.email}
                  onChange={(event) => {
                    setField('email', event.target.value);
                  }}
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="customer-document">DNI / CUIT</FieldLabel>
                <Input
                  id="customer-document"
                  value={formData.documentId}
                  onChange={(event) => {
                    setField('documentId', event.target.value);
                  }}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="customer-address">Dirección</FieldLabel>
                <DictatedInput
                  id="customer-address"
                  value={formData.address}
                  onChange={(value) => {
                    setField('address', value);
                  }}
                />
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="customer-notes">Notas</FieldLabel>
              <DictatedTextarea
                id="customer-notes"
                rows={3}
                value={formData.notes}
                onChange={(value) => {
                  setField('notes', value);
                }}
              />
            </Field>
            <Field orientation="horizontal">
              <Switch
                id="customer-notify"
                checked={formData.notifyOptIn}
                onCheckedChange={(checked) => {
                  setField('notifyOptIn', checked);
                }}
              />
              <FieldLabel htmlFor="customer-notify">Acepta avisos de servicio</FieldLabel>
            </Field>
            <Field orientation="horizontal">
              <Switch
                id="customer-marketing"
                checked={formData.marketingOptIn}
                onCheckedChange={(checked) => {
                  setField('marketingOptIn', checked);
                }}
              />
              <FieldLabel htmlFor="customer-marketing">Acepta promociones</FieldLabel>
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
