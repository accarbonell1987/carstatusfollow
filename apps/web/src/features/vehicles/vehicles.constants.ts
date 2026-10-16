import type { VehicleFormData } from './vehicles.types';

export const PAGE_SIZE = 20;

/** Mirrors the API: a vehicle is registered with at least one photo and keeps one. */
export const MIN_VEHICLE_PHOTOS = 1;

/** Repairs listed on a vehicle's page; the rest are one link away. */
export const RECENT_REPAIRS_SHOWN = 3;

/** Mirrors MAX_PHOTOS_PER_VEHICLE in the API. */
export const MAX_VEHICLE_PHOTOS = 12;

export const EMPTY_VEHICLE_FORM: VehicleFormData = {
  owner: null,
  type: 'car',
  make: '',
  model: '',
  year: '',
  plate: '',
  vin: '',
  color: '',
  usageUnit: 'km',
  currentOdometer: '',
  notes: '',
  photos: [],
};

export { usageUnitLabels, usageUnitShortLabels, vehicleTypeLabels } from '@/shared';
