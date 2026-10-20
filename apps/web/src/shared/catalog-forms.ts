/**
 * The catalog's create and edit forms (parts and labor services). They live here, not in their
 * features, because the order screen also creates catalog entries without leaving the order.
 */
import { parseMoneyInput } from './money';

import type {
  Part,
  PartCreate,
  PartUpdate,
  ServiceType,
  ServiceTypeCreate,
  ServiceTypeUpdate,
} from '@/types/entities';

/** What the part form edits: plain strings, so every input stays controlled. */
export interface PartFormData {
  sku: string;
  name: string;
  brand: string;
  unitPrice: string;
}

export const EMPTY_PART_FORM: PartFormData = {
  sku: '',
  name: '',
  brand: '',
  unitPrice: '',
};

export function toPartFormData(part: Part): PartFormData {
  return {
    sku: part.sku ?? '',
    name: part.name,
    brand: part.brand ?? '',
    unitPrice: String(part.unitPrice).replace('.', ','),
  };
}

/** Blank inputs go as null; the API uppercases the code and trims the rest. */
export function toPartCreate(form: PartFormData): PartCreate {
  return {
    sku: form.sku || null,
    name: form.name,
    brand: form.brand || null,
    unitPrice: parseMoneyInput(form.unitPrice) ?? 0,
  };
}

export const toPartUpdate: (form: PartFormData) => PartUpdate = toPartCreate;

export function isPartFormComplete(form: PartFormData): boolean {
  return form.name.trim() !== '' && parseMoneyInput(form.unitPrice) !== null;
}

/** What the labor service form edits: plain strings, so every input stays controlled. */
export interface ServiceTypeFormData {
  name: string;
  description: string;
  defaultLaborPrice: string;
}

export const EMPTY_SERVICE_TYPE_FORM: ServiceTypeFormData = {
  name: '',
  description: '',
  defaultLaborPrice: '',
};

export function toServiceTypeFormData(serviceType: ServiceType): ServiceTypeFormData {
  return {
    name: serviceType.name,
    description: serviceType.description ?? '',
    defaultLaborPrice: String(serviceType.defaultLaborPrice).replace('.', ','),
  };
}

/** Blank description goes as null; the API trims the rest. */
export function toServiceTypeCreate(form: ServiceTypeFormData): ServiceTypeCreate {
  return {
    name: form.name,
    description: form.description || null,
    defaultLaborPrice: parseMoneyInput(form.defaultLaborPrice) ?? 0,
  };
}

export const toServiceTypeUpdate: (form: ServiceTypeFormData) => ServiceTypeUpdate =
  toServiceTypeCreate;

export function isServiceTypeFormComplete(form: ServiceTypeFormData): boolean {
  return form.name.trim() !== '' && parseMoneyInput(form.defaultLaborPrice) !== null;
}
