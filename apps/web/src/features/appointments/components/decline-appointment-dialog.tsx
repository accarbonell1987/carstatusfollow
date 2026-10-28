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
  FieldDescription,
  FieldLabel,
  Spinner,
} from '@core/ui';
import { XIcon } from 'lucide-react';
import { useState, type SyntheticEvent } from 'react';

import { describeAppointmentVehicle, type Appointment } from '../appointments.types';

import { DictatedTextarea } from '@/shared/components';

interface DeclineAppointmentDialogProps {
  /** null keeps the dialog closed. Mount it with a key per appointment to reset the form. */
  appointment: Appointment | null;
  isSubmitting: boolean;
  errorMessage: string | null;
  onSubmit: (message: string) => void;
  onClose: () => void;
}

/** Saying no closes the request for good, so it asks first and lets the shop explain. */
export function DeclineAppointmentDialog({
  appointment,
  isSubmitting,
  errorMessage,
  onSubmit,
  onClose,
}: DeclineAppointmentDialogProps) {
  const [message, setMessage] = useState('');
  const isConfirmed = appointment?.status === 'confirmed';

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit(message);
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
            <DialogTitle>{isConfirmed ? 'Cancelar el turno' : 'Rechazar el pedido'}</DialogTitle>
            <DialogDescription>
              {appointment
                ? `${appointment.customer.name}, ${describeAppointmentVehicle(appointment.vehicle)}. `
                : ''}
              El turno queda cerrado y no se puede volver a confirmar; el cliente puede pedir otro
              desde el portal.
            </DialogDescription>
          </DialogHeader>
          <Field className="py-4">
            {errorMessage ? (
              <Alert variant="destructive">
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            ) : null}
            <FieldLabel htmlFor="decline-message">Motivo para el cliente (opcional)</FieldLabel>
            <DictatedTextarea
              id="decline-message"
              rows={3}
              maxLength={500}
              placeholder="Ej.: esa semana no tenemos lugar, ¿te sirve la siguiente?"
              value={message}
              onChange={(value) => {
                setMessage(value);
              }}
            />
            <FieldDescription>Máximo 500 caracteres ({message.length}/500).</FieldDescription>
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              <XIcon />
              Volver
            </Button>
            <Button type="submit" variant="destructive" disabled={isSubmitting}>
              {isSubmitting ? <Spinner /> : <XIcon />}
              {isConfirmed ? 'Cancelar turno' : 'Rechazar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
