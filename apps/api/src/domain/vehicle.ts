import type { ServiceOrderStatus } from './service-order.js';

export const VEHICLE_TYPES = [
  'car',
  'motorcycle',
  'truck',
  'van',
  'bus',
  'machinery',
  'other',
] as const;

export type VehicleType = (typeof VEHICLE_TYPES)[number];

export type UsageUnit = 'km' | 'mi' | 'hours';

export interface VehicleOwner {
  id: string;
  name: string;
  phone: string | null;
}

export interface Vehicle {
  id: string;
  customerId: string;
  customer: VehicleOwner;
  type: VehicleType;
  make: string;
  model: string;
  year: number | null;
  plate: string | null;
  vin: string | null;
  color: string | null;
  usageUnit: UsageUnit;
  currentOdometer: number;
  notes: string | null;
  /** Where the vehicle stands with the shop, read from its orders. */
  activity: VehicleActivity;
  createdAt: Date;
  updatedAt: Date;
}

/** An order while the vehicle is still at the shop: a finished one waits to be picked up. */
export const IN_SHOP_ORDER_STATUSES = [
  'received',
  'in_progress',
  'waiting_parts',
  'finished',
] as const satisfies readonly ServiceOrderStatus[];

export type InShopOrderStatus = (typeof IN_SHOP_ORDER_STATUSES)[number];

export interface VehicleOpenOrder {
  id: string;
  number: number;
  status: InShopOrderStatus;
}

export interface VehicleActivity {
  /** When its last order opened; cancelled orders do not count as a visit. */
  lastVisitAt: Date | null;
  /** The order it is at the shop for now, the newest if there are several. */
  openOrder: VehicleOpenOrder | null;
}

/** One order of a vehicle, as much as its activity needs. */
export interface VehicleVisit {
  id: string;
  number: number;
  status: ServiceOrderStatus;
  openedAt: Date;
}

export const NO_ACTIVITY: VehicleActivity = { lastVisitAt: null, openOrder: null };

export function isInShopStatus(status: ServiceOrderStatus): status is InShopOrderStatus {
  return (IN_SHOP_ORDER_STATUSES as readonly ServiceOrderStatus[]).includes(status);
}

/** The last visit and the open order, out of a vehicle's orders in any order. */
export function activityOf(visits: readonly VehicleVisit[]): VehicleActivity {
  const newestFirst = visits
    .filter((visit) => visit.status !== 'cancelled')
    .sort((first, second) => second.openedAt.getTime() - first.openedAt.getTime());
  const open = newestFirst.find((visit) => isInShopStatus(visit.status));
  return {
    lastVisitAt: newestFirst[0]?.openedAt ?? null,
    openOrder:
      open && isInShopStatus(open.status)
        ? { id: open.id, number: open.number, status: open.status }
        : null,
  };
}

/** Writable fields, already normalized by VehicleService. */
export interface VehicleInput {
  customerId: string;
  type: VehicleType;
  make: string;
  model: string;
  year: number | null;
  plate: string | null;
  vin: string | null;
  color: string | null;
  usageUnit: UsageUnit;
  currentOdometer: number;
  notes: string | null;
}

export interface VehicleQuery {
  customerId?: string | undefined;
  type?: VehicleType | undefined;
  /** Bounds are inclusive. */
  yearMin?: number | undefined;
  yearMax?: number | undefined;
  odometerMin?: number | undefined;
  odometerMax?: number | undefined;
  /** Only vehicles with an order opened on or after this moment. */
  visitedSince?: Date | undefined;
  /** Only vehicles with no order opened since this moment, cancelled ones aside. */
  idleSince?: Date | undefined;
  /** Only vehicles at the shop right now. */
  inShop?: true | undefined;
  /** Only vehicles whose next service is due or overdue: the maintenance call list. */
  serviceDue?: true | undefined;
}

/** What the repository filters by: the service turns `serviceDue` into the vehicles' ids. */
export type VehicleListQuery = Omit<VehicleQuery, 'serviceDue'> & {
  ids?: readonly string[] | undefined;
};

/** "ab 123-cd" → "AB123CD": the form people type differs, the plate does not. */
export function normalizePlate(plate: string): string {
  return plate.replace(/[\s.-]/g, '').toUpperCase();
}
