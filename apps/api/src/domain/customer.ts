import type { ServiceOrderStatus } from './service-order.js';
import { isInShopStatus } from './vehicle.js';

export type CustomerKind = 'person' | 'company';

export interface Customer {
  id: string;
  kind: CustomerKind;
  name: string;
  documentId: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  notifyOptIn: boolean;
  marketingOptIn: boolean;
  vehicleCount: number;
  /** Where the customer stands with the shop, read from their orders and portal sessions. */
  activity: CustomerActivity;
  createdAt: Date;
  updatedAt: Date;
}

export interface CustomerActivity {
  /** When their last order opened; cancelled orders are not visits. */
  lastVisitAt: Date | null;
  /** How many of their orders are at the shop now. */
  ordersInShop: number;
  /** Whether they ever opened the customer portal. */
  hasUsedPortal: boolean;
}

export const NO_CUSTOMER_ACTIVITY: CustomerActivity = {
  lastVisitAt: null,
  ordersInShop: 0,
  hasUsedPortal: false,
};

/** One order of a customer, as much as their activity needs. */
export interface CustomerVisit {
  status: ServiceOrderStatus;
  openedAt: Date;
}

export function customerActivityOf(
  visits: readonly CustomerVisit[],
  hasUsedPortal: boolean
): CustomerActivity {
  const counted = visits.filter((visit) => visit.status !== 'cancelled');
  const last = Math.max(...counted.map((visit) => visit.openedAt.getTime()));
  return {
    lastVisitAt: counted.length === 0 ? null : new Date(last),
    ordersInShop: counted.filter((visit) => isInShopStatus(visit.status)).length,
    hasUsedPortal,
  };
}

/** The list's filters, on top of page and search. */
export interface CustomerQuery {
  kind?: CustomerKind | undefined;
  /** Only customers with a vehicle at the shop now. */
  inShop?: true | undefined;
  /** Only customers a status email cannot reach: no email, or no consent to notices. */
  noEmailNotices?: true | undefined;
  /** Only customers who never opened the portal. */
  noPortal?: true | undefined;
  /** Only customers with neither phone nor email: nobody can tell them anything. */
  unreachable?: true | undefined;
}

/** Writable fields. Optional text fields take null to clear them. */
export interface CustomerInput {
  kind: CustomerKind;
  name: string;
  documentId: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  notifyOptIn: boolean;
  marketingOptIn: boolean;
}

/**
 * The digits to look for in stored phones, which keep the format people typed: "0981 123 456",
 * "+595981123456" and "(0981) 123-456" are one number, so the country code and the leading 0
 * are left out. null when the text is not a phone: a plate also carries digits. Empty when only
 * the country code has been typed, so every number is still a candidate.
 */
export function phoneSearchDigits(search: string): string | null {
  if (!/^[\d\s()+.-]+$/.test(search)) {
    return null;
  }
  const compact = search.replace(/[\s().-]/g, '');
  const isInternational = /^(?:\+|00)/.test(compact);
  const number = compact.replace(/^(?:\+|00)/, '').replace(/\+/g, '');
  if (isInternational && number !== '' && '595'.startsWith(number)) {
    return '';
  }
  const digits = number
    // Behind "+" or "00" it is the country code however little follows; bare, only in front
    // of a whole number: "595" may also be the middle of one.
    .replace(isInternational ? /^595/ : /^595(?=\d{8})/, '')
    .replace(/^0/, '');
  return digits === '' ? null : digits;
}

/** A name as searches compare it: no accents, tildes or diaereses, in lower case. */
export function foldAccents(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}
