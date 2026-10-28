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
  FieldError,
  Input,
  ToggleGroup,
  ToggleGroupItem,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@core/ui';
import { PlusIcon, SaveIcon, XIcon } from 'lucide-react';
import type { ReactNode, SyntheticEvent } from 'react';

import { itemKindLabels, newEntryLabels } from '../service-orders.constants';
import {
  validateItemForm,
  type ItemFormData,
  type ServiceOrderItemKind,
} from '../service-orders.types';

import { useSubmitAttempt } from '@/shared';
import { DictatedInput, MoneyInput } from '@/shared/components';

interface ItemFormDialogProps {
  open: boolean;
  isEditing: boolean;
  formData: ItemFormData;
  isSaving: boolean;
  /** The shop's currency: the price field's decimals and symbol. */
  currency: string;
  /** The catalog picker for the chosen kind, built by the page. */
  catalogPicker: ReactNode;
  /** Opens a form to add the missing service or part to the catalog; absent without permission. */
  onCreateCatalogEntry?: (() => void) | undefined;
  onKindChange: (kind: ServiceOrderItemKind) => void;
  onFormChange: (formData: ItemFormData) => void;
  onSubmit: () => void;
  onClose: () => void;
}

export function ItemFormDialog({
  open,
  isEditing,
  formData,
  isSaving,
  currency,
  catalogPicker,
  onCreateCatalogEntry,
  onKindChange,
  onFormChange,
  onSubmit,
  onClose,
}: ItemFormDialogProps) {
  const { errors, submit } = useSubmitAttempt(open, validateItemForm(formData));
  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    submit(event.currentTarget, onSubmit, {
      description: 'item-description',
      quantity: 'item-quantity',
      unitPrice: 'item-price',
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
            <DialogTitle>{isEditing ? 'Editar ítem' : 'Agregar ítem'}</DialogTitle>
            <DialogDescription>
              El precio queda guardado en la orden aunque después cambie el catálogo.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup className="py-4">
            {isEditing ? null : (
              <>
                <ToggleGroup
                  type="single"
                  variant="outline"
                  value={formData.kind}
                  onValueChange={(value) => {
                    if (value) {
                      onKindChange(value as ServiceOrderItemKind);
                    }
                  }}
                >
                  <ToggleGroupItem value="labor">{itemKindLabels.labor}</ToggleGroupItem>
                  <ToggleGroupItem value="part">{itemKindLabels.part}</ToggleGroupItem>
                </ToggleGroup>
                <Field>
                  <FieldLabel htmlFor="item-catalog">Del catálogo</FieldLabel>
                  <div className="flex gap-2">
                    <div className="min-w-0 flex-1">{catalogPicker}</div>
                    {onCreateCatalogEntry ? (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            aria-label={newEntryLabels[formData.kind]}
                            onClick={onCreateCatalogEntry}
                          >
                            <PlusIcon />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>{newEntryLabels[formData.kind]}</TooltipContent>
                      </Tooltip>
                    ) : null}
                  </div>
                  <FieldDescription>Opcional: completa el nombre y el precio.</FieldDescription>
                </Field>
              </>
            )}
            <Field>
              <FieldLabel htmlFor="item-description" required>
                Descripción
              </FieldLabel>
              <DictatedInput
                id="item-description"
                maxLength={300}
                aria-invalid={!!errors.description}
                value={formData.description}
                onChange={(value) => {
                  onFormChange({ ...formData, description: value });
                }}
              />
              <FieldDescription>
                Máximo 300 caracteres ({formData.description.length}/300).
              </FieldDescription>
              <FieldError>{errors.description}</FieldError>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="item-quantity" required>
                  Cantidad
                </FieldLabel>
                <Input
                  id="item-quantity"
                  aria-invalid={!!errors.quantity}
                  inputMode="decimal"
                  value={formData.quantity}
                  onChange={(event) => {
                    onFormChange({ ...formData, quantity: event.target.value });
                  }}
                />
                <FieldError>{errors.quantity}</FieldError>
              </Field>
              <Field>
                <FieldLabel htmlFor="item-price">Precio unitario</FieldLabel>
                <MoneyInput
                  id="item-price"
                  aria-invalid={!!errors.unitPrice}
                  currency={currency}
                  value={formData.unitPrice}
                  placeholder="0"
                  onChange={(value) => {
                    onFormChange({ ...formData, unitPrice: value });
                  }}
                />
                <FieldError>{errors.unitPrice}</FieldError>
              </Field>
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
      </DialogContent>
    </Dialog>
  );
}
