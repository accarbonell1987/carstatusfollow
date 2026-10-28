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
  FieldDescription,
} from '@core/ui';
import { CheckIcon, ClipboardCheckIcon, XIcon } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode, SyntheticEvent } from 'react';

import { validateOpenOrderForm, type OpenOrderFormData } from '../service-orders.types';

import { routes, useSubmitAttempt } from '@/shared';
import { DictatedTextarea, NumberInput } from '@/shared/components';

interface QuickOrderDialogProps {
  open: boolean;
  form: OpenOrderFormData;
  isSaving: boolean;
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
  vehiclePicker,
  onFormChange,
  onSubmit,
  onClose,
}: QuickOrderDialogProps) {
  const { errors, submit } = useSubmitAttempt(open, validateOpenOrderForm(form));
  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    submit(event.currentTarget, onSubmit, {
      vehicle: 'quick-order-vehicle',
      odometerIn: 'quick-order-odometer',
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
            <DialogTitle>Nueva orden</DialogTitle>
            <DialogDescription>
              Sin pasar por la recepción: elegí el vehículo y anotá qué pide el cliente. La
              recepción se completa después en la orden, si hace falta.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup className="py-4">
            <Field>
              <FieldLabel htmlFor="quick-order-vehicle" required>
                Vehículo
              </FieldLabel>
              <div
                data-invalid={!!errors.vehicle}
                className="data-[invalid=true]:[&_button]:border-destructive data-[invalid=true]:[&_input]:border-destructive"
              >
                {vehiclePicker}
              </div>
              <FieldError>{errors.vehicle}</FieldError>
            </Field>
            <Field>
              <FieldLabel htmlFor="quick-order-odometer" required>
                Kilometraje al ingresar
              </FieldLabel>
              <NumberInput
                id="quick-order-odometer"
                aria-invalid={!!errors.odometerIn}
                value={form.odometerIn}
                suffix="km"
                disabled={isSaving}
                onChange={(odometerIn) => {
                  onFormChange({ ...form, odometerIn });
                }}
              />
              <FieldDescription>Máximo 99.999.999 km.</FieldDescription>
              <FieldError>{errors.odometerIn}</FieldError>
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
            <Button type="submit" disabled={isSaving}>
              <CheckIcon />
              {isSaving ? 'Abriendo…' : 'Abrir orden'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
