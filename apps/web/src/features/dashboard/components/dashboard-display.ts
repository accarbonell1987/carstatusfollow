import type { DashboardVehicle } from '@/types/dashboard';

export function describeVehicle(vehicle: DashboardVehicle): string {
  return `${vehicle.make} ${vehicle.model}${vehicle.plate ? ` · ${vehicle.plate}` : ''}`;
}

export function formatShopDate(
  date: string,
  timezone: string,
  options: Intl.DateTimeFormatOptions
): string {
  return new Intl.DateTimeFormat('es-PY', { ...options, timeZone: timezone }).format(
    new Date(date)
  );
}

/** Date-only deadlines are calendar dates, never instants converted to the viewer's zone. */
export function formatCalendarDate(date: string): string {
  return formatShopDate(`${date}T12:00:00Z`, 'UTC', {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
  });
}
