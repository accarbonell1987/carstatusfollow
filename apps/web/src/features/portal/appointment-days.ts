/** A day the customer can tap when asking for an appointment. */
export interface AppointmentDay {
  /** A calendar day, "2026-10-28". */
  date: string;
  weekday: string;
  day: string;
}

const weekdayFormat = new Intl.DateTimeFormat('es-AR', { weekday: 'short', timeZone: 'UTC' });
const shortDateFormat = new Intl.DateTimeFormat('es-AR', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

const toDate = (calendarDay: string) => new Date(`${calendarDay}T00:00:00Z`);

/**
 * The next days from the earliest one the shop takes, Sundays left out, as chips to tap. Later
 * days go through the date field.
 */
export function buildAppointmentDays(
  earliest: string,
  latest: string,
  count: number
): AppointmentDay[] {
  const days: AppointmentDay[] = [];
  const cursor = toDate(earliest);
  while (days.length < count) {
    const date = cursor.toISOString().slice(0, 10);
    if (date > latest) {
      break;
    }
    if (cursor.getUTCDay() !== 0) {
      days.push({
        date,
        weekday: weekdayFormat.format(cursor).replace('.', ''),
        day: String(cursor.getUTCDate()),
      });
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return days;
}

/** "2026-12-22" → "22 dic". */
export function formatShortDay(calendarDay: string): string {
  return shortDateFormat.format(toDate(calendarDay)).replace('.', '');
}
