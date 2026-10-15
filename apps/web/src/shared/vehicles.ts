import type { UsageUnit, VehicleType } from '@/types/entities';

/** Shared by every screen that shows a vehicle: its form, the list, the reminders. */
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
