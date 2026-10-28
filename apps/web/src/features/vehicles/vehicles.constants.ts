import type { VehicleFormData } from './vehicles.types';

export const PAGE_SIZE = 20;

/** Mirrors the API: a vehicle is registered with at least one photo and keeps one. */
export const MIN_VEHICLE_PHOTOS = 1;

/** Repairs listed on a vehicle's page; the rest are one link away. */
export const RECENT_REPAIRS_SHOWN = 3;

/** Orders the side panel lists under "Últimas visitas"; the history has the rest. */
export const SHEET_RECENT_ORDERS = 3;

/** Reminders the summary panel lists under "Necesitan un llamado". */
export const CALL_LIST_SHOWN = 4;

/** Plan rows the side panel lists; the vehicle's page has all of them. */
export const SHEET_PLAN_ROWS = 3;

/** Catalog services offered when adding one to a vehicle's plan. */
export const PLAN_SERVICE_OPTIONS_LIMIT = 100;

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
