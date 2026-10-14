import type {
  UsageUnit,
  Vehicle,
  VehicleCreate,
  VehicleType,
  VehicleUpdate,
} from '@/types/entities';

export type { Vehicle, VehicleCreate, VehicleUpdate } from '@/types/entities';

export interface VehicleOwnerOption {
  id: string;
  name: string;
}

/** What the form edits: plain strings, so every input stays controlled. */
export interface VehicleFormData {
  owner: VehicleOwnerOption | null;
  type: VehicleType;
  make: string;
  model: string;
  year: string;
  plate: string;
  vin: string;
  color: string;
  usageUnit: UsageUnit;
  currentOdometer: string;
  notes: string;
}

export function toVehicleFormData(vehicle: Vehicle): VehicleFormData {
  return {
    owner: { id: vehicle.customer.id, name: vehicle.customer.name },
    type: vehicle.type,
    make: vehicle.make,
    model: vehicle.model,
    year: vehicle.year === null ? '' : String(vehicle.year),
    plate: vehicle.plate ?? '',
    vin: vehicle.vin ?? '',
    color: vehicle.color ?? '',
    usageUnit: vehicle.usageUnit,
    currentOdometer: String(vehicle.currentOdometer),
    notes: vehicle.notes ?? '',
  };
}

/** Blank inputs go as null; the API normalizes plate and VIN. */
export function toVehicleCreate(form: VehicleFormData): VehicleCreate {
  return {
    customerId: form.owner?.id ?? '',
    type: form.type,
    make: form.make,
    model: form.model,
    year: form.year === '' ? null : Number(form.year),
    plate: form.plate || null,
    vin: form.vin || null,
    color: form.color || null,
    usageUnit: form.usageUnit,
    currentOdometer: form.currentOdometer === '' ? 0 : Number(form.currentOdometer),
    notes: form.notes || null,
  };
}

export const toVehicleUpdate: (form: VehicleFormData) => VehicleUpdate = toVehicleCreate;

export function isVehicleFormComplete(form: VehicleFormData): boolean {
  return form.owner !== null && form.make.trim() !== '' && form.model.trim() !== '';
}
