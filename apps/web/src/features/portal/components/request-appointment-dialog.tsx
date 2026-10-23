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
  Textarea,
  ToggleGroup,
  ToggleGroupItem,
} from '@core/ui';
import { SendIcon, XIcon } from 'lucide-react';
import { useState, type SyntheticEvent } from 'react';

import { appointmentSlotLabels } from '../portal.constants';
import type { AppointmentSlot } from '../portal.types';

import { Scene } from '@/shared/components';

export interface AppointmentFormData {
  preferredDate: string;
  preferredSlot: AppointmentSlot;
  reason: string;
}

interface RequestAppointmentDialogProps {
  /** What the visit is for; null keeps the dialog closed. */
  target: { vehicleName: string; serviceName: string | null } | null;
  /** The shop's name, for the confirmation once the request went through. */
  shopName: string;
  /** The request went through: the dialog says so instead of showing the form. */
  isDone: boolean;
  earliestDate: string;
  latestDate: string;
  isSubmitting: boolean;
  errorMessage: string | null;
  onSubmit: (form: AppointmentFormData) => void;
  onClose: () => void;
}

const slots: AppointmentSlot[] = ['morning', 'afternoon'];

/** The customer offers a day and part of it; the shop answers with the exact time. */
export function RequestAppointmentDialog({
  target,
  shopName,
  isDone,
  earliestDate,
  latestDate,
  isSubmitting,
  errorMessage,
  onSubmit,
  onClose,
}: RequestAppointmentDialogProps) {
  const [form, setForm] = useState<AppointmentFormData>({
    preferredDate: '',
    preferredSlot: 'morning',
    reason: '',
  });
  const isDateValid = form.preferredDate >= earliestDate && form.preferredDate <= latestDate;

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit(form);
  };

  return (
    <Dialog
      open={target !== null}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        {isDone ? (
          <div className="flex flex-col items-center gap-2 py-2 text-center">
            <Scene illustration="calendar" className="h-36 w-44" />
            <DialogTitle>¡Listo! Pediste el turno</DialogTitle>
            <DialogDescription>
              {shopName} te confirma la hora por email. Lo ves acá en “Tus turnos”.
            </DialogDescription>
            <Button className="mt-4" onClick={onClose}>
              Volver a mi vehículo
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>Pedir turno</DialogTitle>
              <DialogDescription>
                {target
                  ? `Para tu ${target.vehicleName}${target.serviceName ? `: ${target.serviceName}` : ''}. `
                  : ''}
                Elegí el día y si te queda mejor a la mañana o a la tarde. El taller te confirma la
                hora por email.
              </DialogDescription>
            </DialogHeader>
            <FieldGroup className="py-4">
              {errorMessage ? (
                <Alert variant="destructive">
                  <AlertDescription>{errorMessage}</AlertDescription>
                </Alert>
              ) : null}
              <Field>
                <FieldLabel htmlFor="appointment-date">Día</FieldLabel>
                <Input
                  id="appointment-date"
                  type="date"
                  min={earliestDate}
                  max={latestDate}
                  value={form.preferredDate}
                  onChange={(event) => {
                    setForm({ ...form, preferredDate: event.target.value });
                  }}
                  required
                />
              </Field>
              <Field>
                <FieldLabel id="appointment-slot-label">Horario</FieldLabel>
                <ToggleGroup
                  type="single"
                  variant="outline"
                  aria-labelledby="appointment-slot-label"
                  value={form.preferredSlot}
                  onValueChange={(value) => {
                    if (value) {
                      setForm({ ...form, preferredSlot: value as AppointmentSlot });
                    }
                  }}
                  className="w-full"
                >
                  {slots.map((slot) => (
                    <ToggleGroupItem key={slot} value={slot} className="flex-1">
                      {appointmentSlotLabels[slot]}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </Field>
              <Field>
                <FieldLabel htmlFor="appointment-reason">
                  {target?.serviceName ? '¿Algo más que quieras contarnos?' : '¿Qué necesitás?'}
                </FieldLabel>
                <Textarea
                  id="appointment-reason"
                  rows={3}
                  maxLength={500}
                  placeholder={target?.serviceName ? 'Opcional' : 'Ej.: service de los 60.000 km'}
                  value={form.reason}
                  onChange={(event) => {
                    setForm({ ...form, reason: event.target.value });
                  }}
                />
              </Field>
            </FieldGroup>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                <XIcon />
                Cancelar
              </Button>
              <Button type="submit" disabled={isSubmitting || !isDateValid}>
                {isSubmitting ? <Spinner /> : <SendIcon />}
                Pedir turno
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
