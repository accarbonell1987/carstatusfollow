'use client';

import { EMPTY_VEHICLE_FORM, PAGE_SIZE } from '../vehicles.constants';
import {
  toVehicleCreate,
  toVehicleFormData,
  toVehicleUpdate,
  type VehicleFormData,
} from '../vehicles.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { useResourcePage } from '@/hooks/use-resource-page';
import { preparePhoto } from '@/shared';

export function useVehicles() {
  const { vehicles } = useDomainServices();

  // One request with the vehicle and its photos: the API keeps both or neither, so a failed
  // upload leaves no vehicle behind and the form stays open to try again.
  const register = async (form: VehicleFormData) =>
    vehicles.register(
      toVehicleCreate(form),
      await Promise.all(form.photos.map((file) => preparePhoto(file, true)))
    );

  return useResourcePage({
    service: vehicles,
    pageSize: PAGE_SIZE,
    emptyForm: EMPTY_VEHICLE_FORM,
    toCreate: toVehicleCreate,
    toUpdate: toVehicleUpdate,
    toForm: toVehicleFormData,
    create: register,
    messages: {
      created: 'Vehículo creado con sus fotos.',
      updated: 'Vehículo actualizado.',
      deleted: 'Vehículo borrado.',
    },
  });
}
