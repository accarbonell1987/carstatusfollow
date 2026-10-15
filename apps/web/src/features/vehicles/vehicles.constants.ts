import type { VehicleFormData } from './vehicles.types';

export const PAGE_SIZE = 20;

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
};

export { usageUnitLabels, usageUnitShortLabels, vehicleTypeLabels } from '@/shared';
