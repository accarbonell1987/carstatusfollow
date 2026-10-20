import type { CalendarDate, MaintenanceDue } from './maintenance.js';
import type { RepairJob, RepairJobStatus, RepairProgress, RepairStageState } from './repair-job.js';
import type { ServiceOrder, ServiceOrderStatus } from './service-order.js';
import type { ShopProfile } from './shop.js';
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
  /** Short-lived link to the vehicle's cover photo; null when it has none. */
  coverPhotoUrl: string | null;
  /** The visit in progress, or one finished and waiting to be picked up. */
  currentOrder: Pick<PortalOrder, 'id' | 'number' | 'status' | 'openedAt'> | null;
  /** A long repair still in the shop (active or on hold), newest first. */
  currentRepair:
    | (Pick<PortalRepair, 'id' | 'number' | 'title' | 'status' | 'progress' | 'currentStageId'> & {
        currentStageTitle: string | null;
      })
    | null;
}

/**
 * One stage as its customer sees it. Amounts are null when the shop keeps the repair's
 * costs to itself.
 */
export interface PortalRepairStage {
  id: string;
  position: number;
  title: string;
  customerNote: string | null;
  isExternal: boolean;
  estimatedEndDate: CalendarDate | null;
  state: RepairStageState;
  /** The order behind the stage, which the portal already lists with its items. */
  order: { id: string; number: number; finishedAt: Date | null } | null;
  estimatedAmount: number | null;
  spent: number | null;
}

/** A repair as its customer sees it: no internal notes, no shop staff. */
export interface PortalRepair {
  id: string;
  number: number;
  title: string;
  summary: string | null;
  status: Exclude<RepairJobStatus, 'cancelled'>;
  holdReason: string | null;
  estimatedEndDate: CalendarDate | null;
  startedAt: Date;
  finishedAt: Date | null;
  currentStageId: string | null;
  progress: RepairProgress;
  /** Null when the shop chose not to show costs. */
  costs: { estimated: number; spent: number } | null;
  stages: PortalRepairStage[];
}

/**
 * What a customer may see of a repair: cancelled ones and other owners' repairs mean nothing
 * to them, so they are left out entirely, like cancelled orders.
 */
export function toPortalRepair(job: RepairJob, customerId: string): PortalRepair | null {
  if (job.status === 'cancelled' || job.customer.id !== customerId) {
    return null;
  }
  const { areCostsVisible } = job;
  return {
    id: job.id,
    number: job.number,
    title: job.title,
    summary: job.summary,
    status: job.status,
    holdReason: job.status === 'on_hold' ? job.holdReason : null,
    estimatedEndDate: job.estimatedEndDate,
    startedAt: job.startedAt,
    finishedAt: job.finishedAt,
    currentStageId: job.currentStageId,
    progress: job.progress,
    costs: areCostsVisible ? { estimated: job.costs.estimated, spent: job.costs.spent } : null,
    stages: job.stages.map((stage) => ({
      id: stage.id,
      position: stage.position,
      title: stage.title,
      customerNote: stage.customerNote,
      isExternal: stage.isExternal,
      estimatedEndDate: stage.estimatedEndDate,
      state: stage.state,
      // A cancelled order is not shown in the portal, so it is not linked either.
      order:
        stage.order && stage.order.status !== 'cancelled'
          ? { id: stage.order.id, number: stage.order.number, finishedAt: stage.order.finishedAt }
          : null,
      estimatedAmount: areCostsVisible && !stage.isSkipped ? stage.estimatedAmount : null,
      spent:
        areCostsVisible && stage.order && stage.order.status !== 'cancelled'
          ? stage.order.total
          : null,
    })),
  };
}

/** The line a vehicle card shows while a repair is open. */
export function toCurrentRepair(repair: PortalRepair): NonNullable<PortalVehicle['currentRepair']> {
  const { id, number, title, status, progress, currentStageId } = repair;
  return {
    id,
    number,
    title,
    status,
    progress,
    currentStageId,
    currentStageTitle: repair.stages.find((stage) => stage.id === currentStageId)?.title ?? null,
  };
}

export interface PortalOverview {
  shop: Omit<ShopProfile, 'timezone'>;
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
  /** Newest first, cancelled ones left out. */
  repairs: PortalRepair[];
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
