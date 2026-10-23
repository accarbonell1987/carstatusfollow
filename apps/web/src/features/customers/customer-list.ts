/**
 * The rules behind the customers list: what the quick filters ask the API for and how a
 * customer's reach reads in a row. Kept apart from React so they are testable.
 */
import { customerKindLabels } from './customers.constants';
import type { Customer, CustomerKind } from './customers.types';

import type { StatusTone } from '@/shared';

export type CustomerKindFilter = CustomerKind | 'all';

export interface CustomerListFilters {
  kind: CustomerKindFilter;
  inShop: boolean;
  noEmailNotices: boolean;
  noPortal: boolean;
}

export const NO_CUSTOMER_FILTERS: CustomerListFilters = {
  kind: 'all',
  inShop: false,
  noEmailNotices: false,
  noPortal: false,
};

export type CustomerQuickFilter = 'inShop' | 'noEmailNotices' | 'noPortal';

export const customerQuickFilterLabels: Record<CustomerQuickFilter, string> = {
  inShop: 'Con vehículo en el taller',
  noEmailNotices: 'Sin mail para avisos',
  noPortal: 'Sin portal',
};

export const customerKindFilterLabels: Record<CustomerKindFilter, string> = {
  all: 'Todos',
  person: 'Personas',
  company: 'Empresas',
};

/** The query parameters the filters add to `GET /customers/filter`; off filters add nothing. */
export function toCustomerFilterParams(filters: CustomerListFilters): Record<string, string> {
  return {
    ...(filters.kind === 'all' ? {} : { kind: filters.kind }),
    ...(filters.inShop ? { inShop: 'true' } : {}),
    ...(filters.noEmailNotices ? { noEmailNotices: 'true' } : {}),
    ...(filters.noPortal ? { noPortal: 'true' } : {}),
  };
}

export function hasCustomerFilters(filters: CustomerListFilters): boolean {
  return filters.kind !== 'all' || filters.inShop || filters.noEmailNotices || filters.noPortal;
}

export interface CustomerReach {
  label: string;
  tone: StatusTone;
}

/** How the shop can tell them their vehicle is ready: by email, only by WhatsApp, or not at all. */
export function describeReach(
  customer: Pick<Customer, 'email' | 'phone' | 'notifyOptIn'>
): CustomerReach {
  if (customer.email && customer.notifyOptIn) {
    return { label: 'Recibe avisos', tone: 'success' };
  }
  if (customer.email && !customer.notifyOptIn) {
    return { label: 'No quiere avisos', tone: 'muted' };
  }
  if (customer.phone) {
    return { label: 'Solo WhatsApp', tone: 'neutral' };
  }
  return { label: 'No se le puede avisar', tone: 'warning' };
}

/** "Empresa · RUC 80012345-6": what kind of customer and their document, under the name. */
export function describeCustomerKind(customer: Pick<Customer, 'kind' | 'documentId'>): string {
  const kind = customerKindLabels[customer.kind];
  return customer.documentId ? `${kind} · ${customer.documentId}` : kind;
}

const sinceFormat = new Intl.DateTimeFormat('es-AR', { month: 'short', year: 'numeric' });

/** "oct. 2025": when they became a customer, short. */
export function formatCustomerSince(createdAt: string): string {
  return sinceFormat.format(new Date(createdAt));
}

/** The WhatsApp greeting from a customer's card. */
export function describeCustomerGreeting(customerName: string, shopName: string): string {
  return `Hola ${customerName}, te escribimos de ${shopName}.`;
}
