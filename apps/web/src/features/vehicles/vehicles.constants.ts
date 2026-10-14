import type { VehicleFormData } from './vehicles.types';

import type { UsageUnit, VehicleType } from '@/types/entities';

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

export const vehicleTypeLabels: Record<VehicleType, string> = {
  car: 'Auto',
  motorcycle: 'Moto',
  truck: 'Camión',
  van: 'Utilitario',
  bus: 'Colectivo',
  machinery: 'Maquinaria',
  other: 'Otro',
};

export const usageUnitLabels: Record<UsageUnit, string> = {
  km: 'Kilómetros',
  mi: 'Millas',
  hours: 'Horas de motor',
};

export const usageUnitShortLabels: Record<UsageUnit, string> = {
  km: 'km',
  mi: 'mi',
  hours: 'h',
};
