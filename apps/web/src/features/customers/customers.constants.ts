import type { CustomerFormData } from './customers.types';

export const PAGE_SIZE = 20;

/** Vehicles the side panel lists; an owner of a bigger fleet has the vehicles screen. */
export const SHEET_VEHICLES = 6;

/** Orders the side panel lists under "Últimas órdenes"; "Todas las órdenes" has the rest. */
export const SHEET_RECENT_ORDERS = 3;

/** Customers the summary lists under "No se les puede avisar". */
export const UNREACHABLE_SHOWN = 4;

export const EMPTY_CUSTOMER_FORM: CustomerFormData = {
  kind: 'person',
  name: '',
  documentId: '',
  phone: '',
  email: '',
  address: '',
  notes: '',
  notifyOptIn: true,
  marketingOptIn: false,
};

export const customerKindLabels = {
  person: 'Persona',
  company: 'Empresa',
} as const;
