import type { MaintenanceDue } from './maintenance.js';
import type { ServiceOrder, ServiceOrderStatus } from './service-order.js';
import type { ShopContact } from './shop.js';
import type { UsageUnit, VehicleType } from './vehicle.js';

/** Who is calling the portal: a customer of one shop, signed in on one device. */
export interface PortalContext {
  sessionId: string;
  shopId: string;
  customerId: string;
}

/** What a stored portal link or session resolves to. */
export interface PortalGrant {
  id: string;
  shopId: string;
  customerId: string;
  expiresAt: Date;
}

export interface PortalSessionRecord extends PortalGrant {
  revokedAt: Date | null;
}

export interface NewPortalGrant {
  customerId: string;
  tokenHash: string;
  expiresAt: Date;
}

export interface NewPortalLink extends NewPortalGrant {
  /** Asked for by the customer from the sticker page, which is rate limited. */
  requested: boolean;
}

/** The vehicle a QR sticker points to, found by its code alone. */
export interface VehicleByCode {
  shopId: string;
  vehicleId: string;
  customerId: string;
  make: string;
  model: string;
}

/** A link the shop can send by WhatsApp or the API sends by email. */
export interface PortalLinkShare {
  url: string;
  expiresAt: Date;
}

/**
 * An order as its customer sees it: no internal notes, no shop staff. Cancelled orders are
 * left out of the portal entirely.
 */
export type PortalOrder = Pick<
  ServiceOrder,
  | 'id'
  | 'number'
  | 'status'
  | 'complaint'
  | 'diagnosis'
  | 'odometerIn'
  | 'items'
  | 'subtotal'
  | 'tax'
  | 'total'
  | 'openedAt'
  | 'finishedAt'
  | 'deliveredAt'
>;

export interface PortalVehicle {
  id: string;
  type: VehicleType;
  make: string;
  model: string;
  year: number | null;
  plate: string | null;
  usageUnit: UsageUnit;
  currentOdometer: number;
  /** The visit in progress, or one finished and waiting to be picked up. */
  currentOrder: Pick<PortalOrder, 'id' | 'number' | 'status' | 'openedAt'> | null;
}

export interface PortalOverview {
  shop: ShopContact & { currency: string };
  customer: { name: string };
  vehicles: PortalVehicle[];
}

export type PortalUpcomingService = Pick<
  MaintenanceDue,
  'id' | 'status' | 'serviceType' | 'dueOdometer' | 'dueDate' | 'distanceLeft' | 'daysLeft'
>;

export interface PortalVehicleDetail {
  vehicle: PortalVehicle;
  /** Newest first. */
  orders: PortalOrder[];
  /** Most urgent first. */
  upcoming: PortalUpcomingService[];
}

/** Statuses of a visit that is not over for the customer yet. */
export const currentOrderStatuses: readonly ServiceOrderStatus[] = [
  'received',
  'in_progress',
  'waiting_parts',
  'finished',
];

/** Everything but cancelled: a cancelled visit means nothing to the customer. */
export const portalOrderStatuses: readonly ServiceOrderStatus[] = [
  ...currentOrderStatuses,
  'delivered',
];

/**
 * 12 characters from an alphabet without look-alikes (0/O, 1/I/L), so a code read off a
 * damaged sticker can be typed. 31^12 is about 2^59: not guessable by counting.
 */
const CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const CODE_LENGTH = 12;

export function generateVehicleCode(randomBytes: (size: number) => Uint8Array): string {
  return Array.from(
    randomBytes(CODE_LENGTH),
    (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]
  ).join('');
}

export function normalizeVehicleCode(code: string): string {
  return code.replace(/[\s-]/g, '').toUpperCase();
}

export function sameEmail(first: string, second: string): boolean {
  return first.trim().toLowerCase() === second.trim().toLowerCase();
}
