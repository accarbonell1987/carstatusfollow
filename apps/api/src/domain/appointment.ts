import { addDays, type CalendarDate } from './maintenance.js';

export type AppointmentStatus = 'requested' | 'confirmed' | 'declined' | 'cancelled';

/** The part of the day the customer prefers; the shop picks the exact time. */
export type AppointmentSlot = 'morning' | 'afternoon';

/**
 * Which appointments a shop list shows. pending: waiting for an answer. upcoming: confirmed
 * for today or later. past: everything else.
 */
export type AppointmentView = 'pending' | 'upcoming' | 'past';

export interface Appointment {
  id: string;
  status: AppointmentStatus;
  customer: { id: string; name: string; phone: string | null; email: string | null };
  vehicle: { id: string; make: string; model: string; plate: string | null };
  serviceType: { id: string; name: string } | null;
  reason: string | null;
  preferredDate: CalendarDate;
  preferredSlot: AppointmentSlot;
  scheduledAt: Date | null;
  shopMessage: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface NewAppointment {
  customerId: string;
  vehicleId: string;
  serviceTypeId: string | null;
  reason: string | null;
  preferredDate: CalendarDate;
  preferredSlot: AppointmentSlot;
}

/** How the shop answers: the time it confirms, or none when it declines. */
export interface AppointmentAnswer {
  status: Extract<AppointmentStatus, 'confirmed' | 'declined' | 'cancelled'>;
  scheduledAt?: Date | undefined;
  shopMessage?: string | null | undefined;
}

/** The shop can answer, and the customer cancel, only while the visit is still open. */
export const openAppointmentStatuses: readonly AppointmentStatus[] = ['requested', 'confirmed'];

/** Open requests a customer can have at once, so the portal cannot flood the shop. */
export const MAX_OPEN_APPOINTMENTS = 3;

/** How far ahead a customer can ask for a day. */
export const BOOKING_HORIZON_DAYS = 60;

/** From tomorrow: the shop needs time to answer. */
export function bookingWindow(today: CalendarDate): {
  earliestDate: CalendarDate;
  latestDate: CalendarDate;
} {
  return { earliestDate: addDays(today, 1), latestDate: addDays(today, BOOKING_HORIZON_DAYS) };
}

/**
 * The instant a shop-calendar day starts in `timezone`. Takes the zone's offset at UTC
 * midnight of that day, exact for zones without a change of offset at midnight.
 */
export function startOfDayIn(date: CalendarDate, timezone: string): Date {
  const utcMidnight = new Date(`${date}T00:00:00.000Z`);
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(utcMidnight);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((candidate) => candidate.type === type)?.value);
  const wallClock = Date.UTC(
    part('year'),
    part('month') - 1,
    part('day'),
    part('hour'),
    part('minute'),
    part('second')
  );
  return new Date(utcMidnight.getTime() - (wallClock - utcMidnight.getTime()));
}
