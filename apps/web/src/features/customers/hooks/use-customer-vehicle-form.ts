'use client';

import { useState } from 'react';
import { toast } from 'sonner';

import type { Customer } from '../customers.types';

import { newVehicleFormFor, toVehicleCreate, type VehicleFormData } from '@/features/vehicles';
import { useDomainServices } from '@/hooks/use-domain-services';
import { getErrorMessage, preparePhoto } from '@/shared';

/**
 * "Nuevo vehículo" from a customer's record: the vehicle form opens already owned by them, so
 * nobody has to go to Vehículos and pick the owner again. A failed save keeps the form open.
 */
export function useCustomerVehicleForm(onCreated: () => void) {
  const { vehicles } = useDomainServices();
  const [formData, setFormData] = useState<VehicleFormData | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const openFor = (customer: Customer) => {
    setFormData(newVehicleFormFor({ id: customer.id, name: customer.name }));
  };

  const close = () => {
    if (!isSaving) {
      setFormData(null);
    }
  };

  const save = async () => {
    if (formData === null) {
      return;
    }
    setIsSaving(true);
    try {
      // Same single request as Vehículos: the API keeps the vehicle and its photos, or neither.
      await vehicles.register(
        toVehicleCreate(formData),
        await Promise.all(formData.photos.map((file) => preparePhoto(file)))
      );
      toast.success('Vehículo creado con sus fotos.');
      setFormData(null);
      onCreated();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  return { formData, isSaving, openFor, close, save, setFormData };
}
