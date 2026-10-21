/**
 * Usage metrics: who uses CarStatus and how, for the platform owner's view in Corehub. Kept
 * to ids and counts, never names, emails or plates, so the numbers can leave the shop.
 */

/** Staff are the hub's signed-in people; customers sign in to the portal. */
export type UsageActor = 'staff' | 'customer';

/** One person of a shop on one day. */
export interface ActivityMark {
  shopId: string;
  actorKind: UsageActor;
  actorId: string;
  /** The UTC day, as YYYY-MM-DD. */
  day: string;
}

/**
 * How a customer reached the portal: an email CarStatus sent (status change, appointment),
 * a link the shop shared by WhatsApp or copied, or the QR sticker's "send me the link".
 */
export type PortalLinkSource = 'email' | 'shop_link' | 'qr';

export const PORTAL_LINK_SOURCES: readonly PortalLinkSource[] = ['email', 'shop_link', 'qr'];

export function isPortalLinkSource(value: unknown): value is PortalLinkSource {
  return PORTAL_LINK_SOURCES.includes(value as PortalLinkSource);
}

/** Facts no business table keeps. A fixed list, so the counts stay comparable over time. */
export type UsageEventName = 'portal_session_opened';

export interface NewUsageEvent {
  shopId: string;
  actorKind: UsageActor;
  actorId: string;
  name: UsageEventName;
  source?: string | undefined;
}

/** What Corehub's backoffice shows for one shop. Windows count back from `generatedAt`. */
export interface ShopUsage {
  shopId: string;
  /** The core-platform tenant: Corehub joins plan and status by it. */
  tenantId: string | null;
  name: string;
  createdAt: Date;
  staff: {
    members: number;
    active7d: number;
    active30d: number;
    /** Days in the last 30 on which anyone of the staff used CarStatus. */
    activeDays30d: number;
    lastActiveOn: string | null;
  };
  customers: {
    total: number;
    /** Customers who opened the portal at least once. */
    withPortal: number;
    active30d: number;
    lastActiveOn: string | null;
    /** Portal sign-ins in the last 30 days by how the customer got the link. */
    signIns30dBySource: Record<PortalLinkSource | 'unknown', number>;
  };
  vehicles: number;
  orders: {
    total: number;
    /** Open now: received, in progress or waiting for parts. */
    inProgress: number;
    /** Finished and waiting for the customer to pick the vehicle up. */
    readyForPickup: number;
    opened30d: number;
    delivered30d: number;
    firstOpenedAt: Date | null;
    firstDeliveredAt: Date | null;
    lastOpenedAt: Date | null;
  };
  appointments30d: { requested: number; confirmed: number; declined: number; cancelled: number };
  repairJobs: { total: number; opened30d: number };
}

export interface UsageSummary {
  generatedAt: Date;
  shops: ShopUsage[];
}

const MS_PER_DAY = 86_400_000;

/** The UTC calendar day of an instant, as stored in activity_days. */
export function toUtcDay(instant: Date): string {
  return instant.toISOString().slice(0, 10);
}

export function daysBefore(instant: Date, days: number): Date {
  return new Date(instant.getTime() - days * MS_PER_DAY);
}
