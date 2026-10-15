import { appointmentSlotLabels, defaultSlotTimes } from './appointments.constants';

import type { Appointment } from '@/types/entities';

export type {
  Appointment,
  AppointmentConfirmation,
  AppointmentSlot,
  AppointmentStatus,
  AppointmentView,
} from '@/types/entities';

const dayFormat = new Intl.DateTimeFormat('es-AR', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});
const longDayFormat = new Intl.DateTimeFormat('es-AR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});
const timeFormat = new Intl.DateTimeFormat('es-AR', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export function describeAppointmentVehicle(vehicle: Appointment['vehicle']): string {
  const name = `${vehicle.make} ${vehicle.model}`;
  return vehicle.plate ? `${name} · ${vehicle.plate}` : name;
}

/** "mar, 20 oct · mañana": what the customer asked for. */
export function describePreferred(
  appointment: Pick<Appointment, 'preferredDate' | 'preferredSlot'>
): string {
  return `${dayFormat.format(atNoon(appointment.preferredDate))} · ${appointmentSlotLabels[appointment.preferredSlot]}`;
}

/** "mar, 20 oct · 09:30". */
export function describeScheduled(scheduledAt: string): string {
  const instant = new Date(scheduledAt);
  return `${dayFormat.format(instant)} · ${timeFormat.format(instant)}`;
}

/**
 * Where the confirm form starts: the time already given when moving a visit, otherwise the
 * day asked for at the usual time for that part of the day.
 */
export function initialConfirmation(
  appointment: Pick<Appointment, 'scheduledAt' | 'preferredDate' | 'preferredSlot'>
): { date: string; time: string } {
  if (appointment.scheduledAt) {
    const instant = new Date(appointment.scheduledAt);
    return {
      date: new Intl.DateTimeFormat('en-CA').format(instant),
      time: timeFormat.format(instant),
    };
  }
  return { date: appointment.preferredDate, time: defaultSlotTimes[appointment.preferredSlot] };
}

/** A day and time on this computer's clock, as the instant the API stores. */
export function toScheduledAt(date: string, time: string): string {
  return new Date(`${date}T${time}`).toISOString();
}

/** The WhatsApp text for a confirmed visit, to send along with the email. */
export function describeConfirmationForCustomer(
  appointment: Pick<Appointment, 'customer' | 'vehicle' | 'scheduledAt'>,
  shopName: string
): string {
  const firstName = appointment.customer.name.split(' ')[0] ?? appointment.customer.name;
  const when = appointment.scheduledAt
    ? ` el ${longDayFormat.format(new Date(appointment.scheduledAt))} a las ${timeFormat.format(new Date(appointment.scheduledAt))}`
    : '';
  return `Hola ${firstName}, te confirmamos el turno para tu ${appointment.vehicle.make} ${appointment.vehicle.model}${when}. ¡Te esperamos! ${shopName}`;
}

/** A "YYYY-MM-DD" day at midday, so formatting it never slips to the day before. */
function atNoon(day: string): Date {
  return new Date(`${day}T12:00:00`);
}
