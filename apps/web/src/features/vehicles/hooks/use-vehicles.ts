'use client';

import { useState } from 'react';

import { toVehicleFilterParams, type VehicleListFilters } from '../vehicle-list';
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

/** The vehicles list with its quick filters, and the dialogs that add, edit and delete. */
export function useVehicles(filters: VehicleListFilters) {
  const { vehicles } = useDomainServices();
  // "Six months ago" is measured from when the page opened, so the query stays the same.
  const [openedAt] = useState(() => new Date());

  // One request with the vehicle and its photos: the API keeps both or neither, so a failed
  // upload leaves no vehicle behind and the form stays open to try again.
  const register = async (form: VehicleFormData) =>
    vehicles.register(
      toVehicleCreate(form),
      await Promise.all(form.photos.map((file) => preparePhoto(file)))
    );

  return useResourcePage({
    service: vehicles,
    pageSize: PAGE_SIZE,
    filters: toVehicleFilterParams(filters, openedAt),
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
