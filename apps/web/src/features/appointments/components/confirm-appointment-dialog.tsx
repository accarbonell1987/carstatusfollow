'use client';

import {
  Alert,
  AlertDescription,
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
  Input,
  Spinner,
} from '@core/ui';
import { CheckIcon, XIcon } from 'lucide-react';
import { useState, type SyntheticEvent } from 'react';

import {
  describeAppointmentVehicle,
  describePreferred,
  initialConfirmation,
  type Appointment,
} from '../appointments.types';

import { DictatedTextarea } from '@/shared/components';

export interface ConfirmationFormData {
  date: string;
  time: string;
  message: string;
}

interface ConfirmAppointmentDialogProps {
  /** null keeps the dialog closed. Mount it with a key per appointment to reset the form. */
  appointment: Appointment | null;
  /** Today on this computer: earlier days cannot be picked. */
  today: string;
  isSubmitting: boolean;
  errorMessage: string | null;
  onSubmit: (form: ConfirmationFormData) => void;
  onClose: () => void;
}

/** The shop picks the exact time; the customer gets it by email. */
export function ConfirmAppointmentDialog({
  appointment,
  today,
  isSubmitting,
  errorMessage,
  onSubmit,
  onClose,
}: ConfirmAppointmentDialogProps) {
  const [form, setForm] = useState<ConfirmationFormData>(() => ({
    ...(appointment ? initialConfirmation(appointment) : { date: '', time: '' }),
    message: appointment?.shopMessage ?? '',
  }));
  const isMoving = appointment?.status === 'confirmed';

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit(form);
  };

  return (
    <Dialog
      open={appointment !== null}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{isMoving ? 'Cambiar la hora del turno' : 'Confirmar turno'}</DialogTitle>
            <DialogDescription>
              {appointment
                ? `${appointment.customer.name}, ${describeAppointmentVehicle(appointment.vehicle)}. Pidió ${describePreferred(appointment)}.`
                : ''}
            </DialogDescription>
          </DialogHeader>
          <FieldGroup className="py-4">
            {errorMessage ? (
              <Alert variant="destructive">
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            ) : null}
            <div className="grid grid-cols-2 gap-3">
              <Field>
                <FieldLabel htmlFor="confirm-date">Día</FieldLabel>
                <Input
                  id="confirm-date"
                  type="date"
                  min={today}
                  value={form.date}
                  onChange={(event) => {
                    setForm({ ...form, date: event.target.value });
                  }}
                  required
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="confirm-time">Hora</FieldLabel>
                <Input
                  id="confirm-time"
                  type="time"
                  step={900}
                  value={form.time}
                  onChange={(event) => {
                    setForm({ ...form, time: event.target.value });
                  }}
                  required
                />
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="confirm-message">Mensaje para el cliente (opcional)</FieldLabel>
              <DictatedTextarea
                id="confirm-message"
                rows={2}
                maxLength={500}
                placeholder="Ej.: traé la cédula verde"
                value={form.message}
                onChange={(value) => {
                  setForm({ ...form, message: value });
                }}
              />
            </Field>
            {appointment && !appointment.customer.email ? (
              <p className="text-muted-foreground text-sm">
                El cliente no tiene email cargado: después avisale por WhatsApp o teléfono.
              </p>
            ) : null}
          </FieldGroup>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              <XIcon />
              Volver
            </Button>
            <Button type="submit" disabled={isSubmitting || form.date < today || !form.time}>
              {isSubmitting ? <Spinner /> : <CheckIcon />}
              {isMoving ? 'Guardar hora' : 'Confirmar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
