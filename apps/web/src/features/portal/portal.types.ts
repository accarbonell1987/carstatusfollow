import { usageUnitShortLabels } from '@/shared';
import type {
  MaintenanceDueStatus,
  PortalOrder,
  PortalUpcomingService,
  ServiceOrderStatus,
  UsageUnit,
} from '@/types/entities';

export type {
  PortalOrder,
  PortalOverview,
  PortalUpcomingService,
  PortalVehicle,
  PortalVehicleDetail,
  ServiceOrderPhoto,
  VehicleCodeSummary,
} from '@/types/entities';
export type { MaintenanceDueStatus, ServiceOrderStatus };

const numberFormat = new Intl.NumberFormat('es-AR');
const dateFormat = new Intl.DateTimeFormat('es-AR', { dateStyle: 'medium' });

export function formatOdometer(value: number, unit: UsageUnit): string {
  return `${numberFormat.format(value)} ${usageUnitShortLabels[unit]}`;
}

export function formatDate(isoInstant: string): string {
  return dateFormat.format(new Date(isoInstant));
}

/** "2027-04-14" → "14/04/2027", without moving it through a timezone. */
export function formatCalendarDate(day: string): string {
  return day.split('-').reverse().join('/');
}

/** "A los 55.000 km o el 14/04/2027": whichever comes first. */
export function describeDueTarget(service: PortalUpcomingService, unit: UsageUnit): string {
  const targets = [
    service.dueOdometer === null ? null : `a los ${formatOdometer(service.dueOdometer, unit)}`,
    service.dueDate === null ? null : `el ${formatCalendarDate(service.dueDate)}`,
  ].filter((target): target is string => target !== null);
  const text = targets.join(' o ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Visits newest first; the current one is still in the shop or waiting to be picked up. */
export function splitOrders(orders: PortalOrder[], currentOrderId: string | null) {
  return {
    current: orders.find((order) => order.id === currentOrderId) ?? null,
    past: orders.filter((order) => order.id !== currentOrderId),
  };
}

/**
 * Where a visit stands on the three steps a customer cares about. Waiting for parts is still
 * the repair step; a delivered visit has every step done.
 */
export function progressStepOf(status: ServiceOrderStatus): number {
  switch (status) {
    case 'received':
      return 0;
    case 'in_progress':
    case 'waiting_parts':
      return 1;
    case 'finished':
      return 2;
    case 'delivered':
    case 'cancelled':
      return 3;
  }
}
