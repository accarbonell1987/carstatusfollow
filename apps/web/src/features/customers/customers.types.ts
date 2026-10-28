import { REQUIRED_MESSAGE, type FieldErrors } from '@/shared';
import type { Customer, CustomerCreate, CustomerKind, CustomerUpdate } from '@/types/entities';

export type { Customer, CustomerCreate, CustomerKind, CustomerUpdate } from '@/types/entities';

/** What the form edits: plain strings, so every input stays controlled. */
export interface CustomerFormData {
  kind: CustomerKind;
  name: string;
  documentId: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
  notifyOptIn: boolean;
  marketingOptIn: boolean;
}

export function validateCustomerForm(form: CustomerFormData): FieldErrors<CustomerFormData> {
  return form.name.trim() ? {} : { name: REQUIRED_MESSAGE };
}

export function toCustomerFormData(customer: Customer): CustomerFormData {
  return {
    kind: customer.kind,
    name: customer.name,
    documentId: customer.documentId ?? '',
    phone: customer.phone ?? '',
    email: customer.email ?? '',
    address: customer.address ?? '',
    notes: customer.notes ?? '',
    notifyOptIn: customer.notifyOptIn,
    marketingOptIn: customer.marketingOptIn,
  };
}

/** Blank inputs go as null; the API trims and normalizes the rest. */
export function toCustomerCreate(form: CustomerFormData): CustomerCreate {
  return {
    kind: form.kind,
    name: form.name,
    documentId: form.documentId || null,
    phone: form.phone || null,
    email: form.email || null,
    address: form.address || null,
    notes: form.notes || null,
    notifyOptIn: form.notifyOptIn,
    marketingOptIn: form.marketingOptIn,
  };
}

export const toCustomerUpdate: (form: CustomerFormData) => CustomerUpdate = toCustomerCreate;
