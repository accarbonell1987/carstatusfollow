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
} from '@core/ui';
import { CheckIcon, ClipboardCheckIcon, XIcon } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode, SyntheticEvent } from 'react';

import type { OpenOrderFormData } from '../service-orders.types';

import { routes } from '@/shared';
import { DictatedTextarea, NumberInput } from '@/shared/components';

interface QuickOrderDialogProps {
  open: boolean;
  form: OpenOrderFormData;
  isSaving: boolean;
  isComplete: boolean;
  /** The vehicle search, built by the page so the dialog stays presentational. */
  vehiclePicker: ReactNode;
  onFormChange: (form: OpenOrderFormData) => void;
  onSubmit: () => void;
  onClose: () => void;
}

/**
 * An order without the reception: for a quick job or a vehicle that is already known. The
 * reception (fuel, warning lights, damages, photos) can still be filled in on the order.
 */
export function QuickOrderDialog({
  open,
  form,
  isSaving,
  isComplete,
  vehiclePicker,
  onFormChange,
  onSubmit,
  onClose,
}: QuickOrderDialogProps) {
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
              Sin pasar por la recepción: elegí el vehículo y anotá qué pide el cliente. La
              recepción se completa después en la orden, si hace falta.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup className="py-4">
            <Field>
              <FieldLabel htmlFor="quick-order-vehicle">Vehículo</FieldLabel>
              {vehiclePicker}
            </Field>
            <Field>
              <FieldLabel htmlFor="quick-order-odometer">Kilometraje al ingresar</FieldLabel>
              <NumberInput
                id="quick-order-odometer"
                value={form.odometerIn}
                suffix="km"
                disabled={isSaving}
                onChange={(odometerIn) => {
                  onFormChange({ ...form, odometerIn });
                }}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="quick-order-complaint">Qué pide el cliente</FieldLabel>
              <DictatedTextarea
                id="quick-order-complaint"
                rows={3}
                value={form.complaint}
                disabled={isSaving}
                placeholder="Cambio de aceite, revisar ruido al frenar…"
                onChange={(complaint) => {
                  onFormChange({ ...form, complaint });
                }}
              />
            </Field>
            <p className="text-muted-foreground text-xs">
              ¿Entra con daños, testigos o fotos?{' '}
              <Link
                href={form.vehicle ? routes.newReceptionFor(form.vehicle.id) : routes.newReception}
                className="text-primary inline-flex items-center gap-1 font-medium hover:underline"
              >
                <ClipboardCheckIcon className="size-3" />
                Hacé la recepción completa
              </Link>
            </p>
          </FieldGroup>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
              <XIcon />
              Cancelar
            </Button>
            <Button type="submit" disabled={isSaving || !isComplete}>
              <CheckIcon />
              {isSaving ? 'Abriendo…' : 'Abrir orden'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
