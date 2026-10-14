'use client';

import { EMPTY_VEHICLE_FORM, PAGE_SIZE } from '../vehicles.constants';
import { toVehicleCreate, toVehicleFormData, toVehicleUpdate } from '../vehicles.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { useResourcePage } from '@/hooks/use-resource-page';

export function useVehicles() {
  const { vehicles } = useDomainServices();

  return useResourcePage({
    service: vehicles,
    pageSize: PAGE_SIZE,
    emptyForm: EMPTY_VEHICLE_FORM,
    toCreate: toVehicleCreate,
    toUpdate: toVehicleUpdate,
    toForm: toVehicleFormData,
    messages: {
      created: 'Vehículo creado.',
      updated: 'Vehículo actualizado.',
      deleted: 'Vehículo borrado.',
    },
  });
}
