'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';

import {
  isOpenOrderFormComplete,
  toServiceOrderCreate,
  type OpenOrderFormData,
} from '../service-orders.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { useSearchOptions } from '@/hooks/use-search-options';
import { EMPTY_INTAKE_FORM, getErrorMessage, routes } from '@/shared';
import type { SearchOption } from '@/shared/components';
import type { Vehicle } from '@/types/entities';

const EMPTY_FORM: OpenOrderFormData = {
  vehicle: null,
  odometerIn: '',
  complaint: '',
  intake: EMPTY_INTAKE_FORM,
  draft: null,
};

const toVehicleOption = (vehicle: Vehicle): SearchOption => ({
  id: vehicle.id,
  label: `${vehicle.make} ${vehicle.model}${vehicle.plate ? ` · ${vehicle.plate}` : ''}`,
  detail: vehicle.customer.name,
});

/**
 * "Nueva orden" without the reception: the vehicle, its km and what the customer asks for.
 * Picking the vehicle fills in its last km; the order opens on its own page.
 */
export function useQuickOrder() {
  const { vehicles, serviceOrders } = useDomainServices();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [form, setForm] = useState<OpenOrderFormData>(EMPTY_FORM);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const vehicleOptions = useSearchOptions(vehicles, toVehicleOption, isPickerOpen);

  const open = () => {
    setForm(EMPTY_FORM);
    setIsOpen(true);
  };

  const close = () => {
    setIsOpen(false);
  };

  const pickVehicle = (vehicle: SearchOption) => {
    setIsPickerOpen(false);
    setForm((current) => ({ ...current, vehicle }));
    vehicles
      .getById(vehicle.id)
      .then((found) => {
        setForm((current) =>
          current.vehicle?.id === found.id && current.odometerIn === ''
            ? { ...current, odometerIn: String(found.currentOdometer) }
            : current
        );
      })
      .catch(() => undefined);
  };

  const submit = async () => {
    if (!isOpenOrderFormComplete(form)) {
      return;
    }
    setIsSaving(true);
    try {
      const order = await serviceOrders.create(toServiceOrderCreate(form));
      toast.success('Orden abierta.');
      setIsOpen(false);
      router.push(routes.serviceOrder(order.id));
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  return {
    isOpen,
    open,
    close,
    form,
    setForm,
    isSaving,
    isComplete: isOpenOrderFormComplete(form),
    picker: {
      isOpen: isPickerOpen,
      setIsOpen: setIsPickerOpen,
      options: vehicleOptions.options,
      search: vehicleOptions.search,
      setSearch: vehicleOptions.setSearch,
      isLoading: vehicleOptions.isLoading,
      pick: pickVehicle,
    },
    submit,
  };
}
