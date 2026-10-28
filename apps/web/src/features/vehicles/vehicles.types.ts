import { EMPTY_VEHICLE_FORM, MAX_VEHICLE_PHOTOS, MIN_VEHICLE_PHOTOS } from './vehicles.constants';

import { parseOdometer, REQUIRED_MESSAGE, type FieldErrors } from '@/shared';
import type {
  UsageUnit,
  Vehicle,
  VehicleCreate,
  VehicleType,
  VehicleUpdate,
} from '@/types/entities';

export type { Vehicle, VehicleCreate, VehicleType, VehicleUpdate } from '@/types/entities';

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
  /** Picked while registering, sent with the vehicle. Editing manages photos on its page. */
  photos: File[];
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
    photos: [],
  };
}

/** A blank vehicle that already belongs to the customer, for adding one from their record. */
export function newVehicleFormFor(owner: VehicleOwnerOption): VehicleFormData {
  return { ...EMPTY_VEHICLE_FORM, owner: { ...owner }, photos: [] };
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
    currentOdometer: parseOdometer(form.currentOdometer) ?? 0,
    notes: form.notes || null,
  };
}

export const toVehicleUpdate: (form: VehicleFormData) => VehicleUpdate = toVehicleCreate;

/** What is missing, by field. A new vehicle also needs its photos; an edit leaves them as they are. */
export function validateVehicleForm(
  form: VehicleFormData,
  isEditing: boolean
): FieldErrors<VehicleFormData> {
  const errors: FieldErrors<VehicleFormData> = {};
  if (!form.owner) errors.owner = REQUIRED_MESSAGE;
  if (!form.make.trim()) errors.make = REQUIRED_MESSAGE;
  if (!form.model.trim()) errors.model = REQUIRED_MESSAGE;
  if (!isEditing) {
    if (form.photos.length < MIN_VEHICLE_PHOTOS) errors.photos = 'Agregá al menos una foto.';
    else if (form.photos.length > MAX_VEHICLE_PHOTOS)
      errors.photos = `Máximo ${String(MAX_VEHICLE_PHOTOS)} fotos.`;
  }
  return errors;
}

/** True when nothing is missing. */
export function isVehicleFormComplete(form: VehicleFormData, isEditing: boolean): boolean {
  return Object.keys(validateVehicleForm(form, isEditing)).length === 0;
}

export function hasEnoughPhotos(photos: File[]): boolean {
  return photos.length >= MIN_VEHICLE_PHOTOS && photos.length <= MAX_VEHICLE_PHOTOS;
}
