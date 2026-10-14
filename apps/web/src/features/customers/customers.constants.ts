import type { CustomerFormData } from './customers.types';

export const PAGE_SIZE = 20;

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
