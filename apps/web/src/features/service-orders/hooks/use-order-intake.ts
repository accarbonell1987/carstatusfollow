'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { useDomainServices } from '@/hooks/use-domain-services';
import {
  getErrorMessage,
  isSameIntake,
  toIntakeFormData,
  toIntakeInput,
  type IntakeFormData,
} from '@/shared';
import type { ServiceOrderIntake } from '@/types/entities';

/** The reception record of an order, loaded into a form and saved back whole. */
export function useOrderIntake(orderId: string) {
  const { serviceOrders } = useDomainServices();
  const [intake, setIntake] = useState<ServiceOrderIntake | null>(null);
  const [form, setForm] = useState<IntakeFormData | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const current = await serviceOrders.getIntake(orderId);
      setIntake(current);
      setForm(toIntakeFormData(current));
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }, [serviceOrders, orderId]);

  useEffect(() => {
    void load();
  }, [load]);

  const save = async () => {
    if (!form) {
      return;
    }
    setIsSaving(true);
    try {
      const saved = await serviceOrders.saveIntake(orderId, toIntakeInput(form));
      setIntake(saved);
      setForm(toIntakeFormData(saved));
      toast.success('Recepción guardada.');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  return {
    intake,
    form,
    isDirty: form !== null && !isSameIntake(form, toIntakeFormData(intake)),
    isSaving,
    setForm,
    save,
  };
}
