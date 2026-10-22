'use client';

import {
  Button,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FieldGroup,
  FieldLabel,
  Textarea,
} from '@core/ui';
import { ChevronDownIcon } from 'lucide-react';
import type { ReactNode, SyntheticEvent } from 'react';

import { isOpenOrderFormComplete, type OpenOrderFormData } from '../service-orders.types';

import { IntakeFields, NumberInput } from '@/shared/components';

interface OpenOrderDialogProps {
  open: boolean;
  formData: OpenOrderFormData;
  isSaving: boolean;
  /** The vehicle picker, built by the page so this dialog stays presentational. */
  vehiclePicker: ReactNode;
  /** What the assistant prepared, when it did; shown above the fields. */
  draftReview?: ReactNode;
  onFormChange: (formData: OpenOrderFormData) => void;
  onSubmit: () => void;
  onClose: () => void;
}

export function OpenOrderDialog({
  open,
  formData,
  isSaving,
  vehiclePicker,
  draftReview,
  onFormChange,
  onSubmit,
  onClose,
}: OpenOrderDialogProps) {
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
            <DialogTitle>Nueva orden</DialogTitle>
            <DialogDescription>
              El cliente de la orden es el dueño actual del vehículo.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup className="py-4">
            {draftReview}
            <Field>
              <FieldLabel htmlFor="order-vehicle">Vehículo</FieldLabel>
              {vehiclePicker}
            </Field>
            <Field>
              <FieldLabel htmlFor="order-odometer">Kilometraje al ingresar</FieldLabel>
              <NumberInput
                id="order-odometer"
                value={formData.odometerIn}
                onChange={(value) => {
                  onFormChange({ ...formData, odometerIn: value });
                }}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="order-complaint">Qué pide el cliente</FieldLabel>
              <Textarea
                id="order-complaint"
                rows={3}
                value={formData.complaint}
                onChange={(event) => {
                  onFormChange({ ...formData, complaint: event.target.value });
                }}
                placeholder="Ruido al frenar, service de los 50.000…"
              />
            </Field>
            <Collapsible
              className="group/intake flex flex-col gap-4"
              // A drafted reception is worth a look: it opens unfolded.
              defaultOpen={formData.draft !== null}
            >
              <CollapsibleTrigger asChild>
                <Button type="button" variant="ghost" className="justify-between px-0">
                  Recepción (opcional)
                  <ChevronDownIcon className="transition-transform group-data-[state=open]/intake:rotate-180" />
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="flex flex-col gap-4">
                <IntakeFields
                  idPrefix="open-order-intake"
                  formData={formData.intake}
                  isDisabled={isSaving}
                  onChange={(intake) => {
                    onFormChange({ ...formData, intake });
                  }}
                />
              </CollapsibleContent>
            </Collapsible>
          </FieldGroup>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSaving || !isOpenOrderFormComplete(formData)}>
              {isSaving ? 'Abriendo…' : 'Abrir orden'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
