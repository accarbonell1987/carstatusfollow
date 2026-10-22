export const VEHICLE_TYPES = [
  'car',
  'motorcycle',
  'truck',
  'van',
  'bus',
  'machinery',
  'other',
] as const;

export type VehicleType = (typeof VEHICLE_TYPES)[number];

export type UsageUnit = 'km' | 'mi' | 'hours';

export interface VehicleOwner {
  id: string;
  name: string;
  phone: string | null;
}

export interface Vehicle {
  id: string;
  customerId: string;
  customer: VehicleOwner;
  type: VehicleType;
  make: string;
  model: string;
  year: number | null;
  plate: string | null;
  vin: string | null;
  color: string | null;
  usageUnit: UsageUnit;
  currentOdometer: number;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/** Writable fields, already normalized by VehicleService. */
export interface VehicleInput {
  customerId: string;
  type: VehicleType;
  make: string;
  model: string;
  year: number | null;
  plate: string | null;
  vin: string | null;
  color: string | null;
  usageUnit: UsageUnit;
  currentOdometer: number;
  notes: string | null;
}

export interface VehicleQuery {
  customerId?: string | undefined;
  type?: VehicleType | undefined;
  /** Bounds are inclusive. */
  yearMin?: number | undefined;
  yearMax?: number | undefined;
  odometerMin?: number | undefined;
  odometerMax?: number | undefined;
  /** Only vehicles with an order opened on or after this moment. */
  visitedSince?: Date | undefined;
}

/** "ab 123-cd" → "AB123CD": the form people type differs, the plate does not. */
export function normalizePlate(plate: string): string {
  return plate.replace(/[\s.-]/g, '').toUpperCase();
}
