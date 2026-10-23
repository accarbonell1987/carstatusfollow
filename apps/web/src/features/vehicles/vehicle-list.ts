/**
 * The rules behind the vehicles list: what the quick filters ask the API for and how a
 * vehicle's standing with the shop reads in a row. Kept apart from React so they are testable.
 */
import type { Vehicle, VehicleType } from './vehicles.types';

import { orderStatusLabels, orderStatusTones, vehicleTypeLabels, type StatusTone } from '@/shared';

/** "Sin visitas hace 6 meses": a vehicle that has not been back in this long. */
export const IDLE_MONTHS = 6;

export type VehicleTypeFilter = VehicleType | 'all';

export type VehicleListView = 'list' | 'photos';

/** The switches above the list. Search and paging live in the list's own state. */
export interface VehicleListFilters {
  type: VehicleTypeFilter;
  inShop: boolean;
  serviceDue: boolean;
  idle: boolean;
}

export const NO_VEHICLE_FILTERS: VehicleListFilters = {
  type: 'all',
  inShop: false,
  serviceDue: false,
  idle: false,
};

export type VehicleQuickFilter = 'inShop' | 'serviceDue' | 'idle';

export const quickFilterLabels: Record<VehicleQuickFilter, string> = {
  inShop: 'En el taller',
  serviceDue: 'Service por vencer',
  idle: `Sin visitas hace ${String(IDLE_MONTHS)} meses`,
};

/** Months back from `now`, on the same day of the month or the last one it has. */
export function monthsBefore(now: Date, months: number): Date {
  const target = new Date(now);
  const day = target.getDate();
  target.setDate(1);
  target.setMonth(target.getMonth() - months);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(day, lastDay));
  return target;
}

/** The query parameters the filters add to `GET /vehicles/filter`; off filters add nothing. */
export function toVehicleFilterParams(
  filters: VehicleListFilters,
  now: Date
): Record<string, string> {
  return {
    ...(filters.type === 'all' ? {} : { type: filters.type }),
    ...(filters.inShop ? { inShop: 'true' } : {}),
    ...(filters.serviceDue ? { serviceDue: 'true' } : {}),
    ...(filters.idle ? { idleSince: monthsBefore(now, IDLE_MONTHS).toISOString() } : {}),
  };
}

export function hasVehicleFilters(filters: VehicleListFilters): boolean {
  return filters.type !== 'all' || filters.inShop || filters.serviceDue || filters.idle;
}

/** What a row says about the vehicle: the order it is here for, or when it last came. */
export interface VehicleStanding {
  label: string;
  tone: StatusTone;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** "Hoy", "Hace 3 días", "Hace 2 meses", "Hace 1 año": how long ago, in round words. */
export function describeTimeAgo(instant: string, now: Date): string {
  const days = Math.max(0, Math.floor((now.getTime() - Date.parse(instant)) / DAY_MS));
  if (days === 0) {
    return 'Hoy';
  }
  if (days < 30) {
    return days === 1 ? 'Ayer' : `Hace ${String(days)} días`;
  }
  const months = Math.floor(days / 30);
  if (months < 12) {
    return months === 1 ? 'Hace 1 mes' : `Hace ${String(months)} meses`;
  }
  const years = Math.floor(days / 365);
  return years <= 1 ? 'Hace 1 año' : `Hace ${String(years)} años`;
}

export function describeStanding({ activity }: Vehicle, now: Date): VehicleStanding {
  if (activity.openOrder) {
    return {
      label: `En el taller · ${orderStatusLabels[activity.openOrder.status]}`,
      tone: orderStatusTones[activity.openOrder.status],
    };
  }
  if (activity.lastVisitAt === null) {
    return { label: 'Sin visitas', tone: 'muted' };
  }
  const idleSince = monthsBefore(now, IDLE_MONTHS);
  return {
    label: `Última visita: ${describeTimeAgo(activity.lastVisitAt, now).toLowerCase()}`,
    tone: Date.parse(activity.lastVisitAt) < idleSince.getTime() ? 'warning' : 'neutral',
  };
}

/** "Toyota Corolla 2018": what people call the vehicle. */
export function describeVehicleName(vehicle: Pick<Vehicle, 'make' | 'model' | 'year'>): string {
  const name = `${vehicle.make} ${vehicle.model}`;
  return vehicle.year === null ? name : `${name} ${String(vehicle.year)}`;
}

const visitDateFormat = new Intl.DateTimeFormat('es-AR', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

/** "Auto · Rojo · últ. visita 20 oct 2026": the row's second line, without what is missing. */
export function describeVehicleMeta(vehicle: Pick<Vehicle, 'type' | 'color' | 'activity'>): string {
  const parts = [vehicleTypeLabels[vehicle.type]];
  const color = vehicle.color?.trim() ?? '';
  if (color !== '') {
    parts.push(color);
  }
  if (vehicle.activity.lastVisitAt !== null) {
    const date = visitDateFormat
      .formatToParts(new Date(vehicle.activity.lastVisitAt))
      .filter((part) => part.type !== 'literal')
      .map((part) => part.value.replace('.', ''))
      .join(' ');
    parts.push(`últ. visita ${date}`);
  }
  return parts.join(' · ');
}

/** The WhatsApp message to the owner from the vehicle's card. */
export function describeOwnerGreeting(
  vehicle: Pick<Vehicle, 'make' | 'model' | 'plate' | 'customer'>,
  shopName: string
): string {
  const name = `${vehicle.make} ${vehicle.model}`;
  const which = vehicle.plate ? `${name} patente ${vehicle.plate}` : name;
  return `Hola ${vehicle.customer.name}, te escribimos de ${shopName} por tu ${which}.`;
}
