import { parseMoneyInput } from '@/shared';
import type { Part, PartCreate, PartUpdate } from '@/types/entities';


export type { Part, PartCreate, PartUpdate } from '@/types/entities';

/** What the form edits: plain strings, so every input stays controlled. */
export interface PartFormData {
  sku: string;
  name: string;
  brand: string;
  unitPrice: string;
}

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
