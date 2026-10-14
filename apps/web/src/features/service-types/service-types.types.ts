import { parseMoneyInput } from '@/shared';
import type { ServiceType, ServiceTypeCreate, ServiceTypeUpdate } from '@/types/entities';


export type { ServiceType, ServiceTypeCreate, ServiceTypeUpdate } from '@/types/entities';

/** What the form edits: plain strings, so every input stays controlled. */
export interface ServiceTypeFormData {
  name: string;
  description: string;
  defaultLaborPrice: string;
}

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
