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
  cn,
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  Input,
  Spinner,
} from '@core/ui';
import { CalendarIcon, CheckIcon, SunIcon, SunsetIcon, XIcon } from 'lucide-react';
import { useState, type SyntheticEvent } from 'react';

import { buildAppointmentDays, formatShortDay } from '../appointment-days';
import {
  validateAppointmentRequest,
  type AppointmentFormData,
} from '../appointment-form-validation';
import type { AppointmentSlot } from '../portal.types';

import { useSubmitAttempt } from '@/shared';
import { DictatedTextarea, Scene } from '@/shared/components';

export type { AppointmentFormData } from '../appointment-form-validation';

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

const slots: { value: AppointmentSlot; label: string; hint: string; icon: typeof SunIcon }[] = [
  { value: 'morning', label: 'Mañana', hint: 'Antes del mediodía', icon: SunIcon },
  { value: 'afternoon', label: 'Tarde', hint: 'Después del mediodía', icon: SunsetIcon },
];

/** How many days show as chips; later ones go through the date field. */
const DAY_CHIPS = 12;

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
  const [isOtherDateOpen, setIsOtherDateOpen] = useState(false);
  const { errors, submit } = useSubmitAttempt(
    target !== null && !isDone,
    validateAppointmentRequest(form, earliestDate, latestDate)
  );
  const days = buildAppointmentDays(earliestDate, latestDate, DAY_CHIPS);
  const isChipDate = days.some((day) => day.date === form.preferredDate);

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    submit(
      event.currentTarget,
      () => {
        onSubmit(form);
      },
      { preferredDate: 'appointment-date' }
    );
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
      {/* On a phone it rises from the bottom, within reach of the thumb. */}
      <DialogContent className="max-h-[90dvh] overflow-y-auto max-sm:top-auto max-sm:bottom-0 max-sm:translate-y-0 max-sm:rounded-t-2xl">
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
          <form noValidate onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>Pedir turno</DialogTitle>
              <DialogDescription>
                {target
                  ? `${target.vehicleName}${target.serviceName ? ` · ${target.serviceName}` : ''}. `
                  : ''}
                El taller te confirma la hora por email.
              </DialogDescription>
            </DialogHeader>
            <FieldGroup className="py-4">
              {errorMessage ? (
                <Alert variant="destructive">
                  <AlertDescription>{errorMessage}</AlertDescription>
                </Alert>
              ) : null}
              <Field>
                <FieldLabel id="appointment-day-label" required>
                  ¿Qué día?
                </FieldLabel>
                <div
                  role="radiogroup"
                  aria-labelledby="appointment-day-label"
                  className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
                >
                  {days.map((day) => {
                    const isPicked = day.date === form.preferredDate;
                    return (
                      <button
                        key={day.date}
                        type="button"
                        role="radio"
                        aria-checked={isPicked}
                        aria-label={formatShortDay(day.date)}
                        onClick={() => {
                          setForm({ ...form, preferredDate: day.date });
                          setIsOtherDateOpen(false);
                        }}
                        className={cn(
                          errors.preferredDate ? 'border-destructive' : '',
                          'focus-visible:ring-ring flex w-14 shrink-0 flex-col items-center rounded-xl border py-2 outline-none focus-visible:ring-2',
                          isPicked
                            ? 'border-primary bg-primary/10 text-primary border-2'
                            : 'hover:bg-muted/60'
                        )}
                      >
                        <span className="text-xs uppercase">{day.weekday}</span>
                        <span className="text-lg font-bold">{day.day}</span>
                      </button>
                    );
                  })}
                </div>
                {isOtherDateOpen ||
                !!errors.preferredDate ||
                (form.preferredDate !== '' && !isChipDate) ? (
                  <Input
                    id="appointment-date"
                    aria-invalid={!!errors.preferredDate}
                    type="date"
                    aria-label="Otra fecha"
                    min={earliestDate}
                    max={latestDate}
                    value={form.preferredDate}
                    onChange={(event) => {
                      setForm({ ...form, preferredDate: event.target.value });
                    }}
                  />
                ) : (
                  <Button
                    id="appointment-date"
                    type="button"
                    variant="link"
                    className="self-start px-0"
                    onClick={() => {
                      setIsOtherDateOpen(true);
                    }}
                  >
                    <CalendarIcon />
                    Otra fecha (hasta el {formatShortDay(latestDate)})
                  </Button>
                )}
                <FieldError>{errors.preferredDate}</FieldError>
              </Field>
              <Field>
                <FieldLabel id="appointment-slot-label">¿Mañana o tarde?</FieldLabel>
                <div
                  role="radiogroup"
                  aria-labelledby="appointment-slot-label"
                  className="grid grid-cols-2 gap-2"
                >
                  {slots.map((slot) => {
                    const isPicked = slot.value === form.preferredSlot;
                    const Icon = slot.icon;
                    return (
                      <button
                        key={slot.value}
                        type="button"
                        role="radio"
                        aria-checked={isPicked}
                        onClick={() => {
                          setForm({ ...form, preferredSlot: slot.value });
                        }}
                        className={cn(
                          'focus-visible:ring-ring flex items-center gap-3 rounded-xl border p-3 text-left outline-none focus-visible:ring-2',
                          isPicked
                            ? 'border-primary bg-primary/10 text-primary border-2'
                            : 'hover:bg-muted/60'
                        )}
                      >
                        <Icon className="size-5 shrink-0" aria-hidden />
                        <span className="flex flex-col">
                          <span className="font-semibold">{slot.label}</span>
                          <span
                            className={cn(
                              'text-xs',
                              isPicked ? 'text-primary/80' : 'text-muted-foreground'
                            )}
                          >
                            {slot.hint}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </Field>
              <Field>
                <FieldLabel htmlFor="appointment-reason">
                  {target?.serviceName ? '¿Algo más que quieras contarnos?' : '¿Qué necesitás?'}{' '}
                  <span className="text-muted-foreground font-normal">(opcional)</span>
                </FieldLabel>
                <DictatedTextarea
                  id="appointment-reason"
                  rows={3}
                  maxLength={500}
                  placeholder="Ej.: service de los 60.000 km y revisar el aire"
                  value={form.reason}
                  onChange={(reason) => {
                    setForm({ ...form, reason });
                  }}
                />
                <FieldDescription>
                  Máximo 500 caracteres ({form.reason.length}/500).
                </FieldDescription>
              </Field>
            </FieldGroup>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                <XIcon />
                Cancelar
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? <Spinner /> : <CheckIcon />}
                Pedir turno
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
