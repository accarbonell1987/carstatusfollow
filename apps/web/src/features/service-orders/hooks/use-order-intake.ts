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
import type { ServiceOrderIntake, VoiceNote } from '@/types/entities';

/**
 * The reception record of an order, loaded into a form and saved back whole by the autosave,
 * with the voice note it was dictated in while the shop keeps it.
 */
export function useOrderIntake(orderId: string) {
  const { serviceOrders } = useDomainServices();
  const [intake, setIntake] = useState<ServiceOrderIntake | null>(null);
  const [form, setForm] = useState<IntakeFormData | null>(null);
  const [voiceNote, setVoiceNote] = useState<VoiceNote | null>(null);

  const load = useCallback(async () => {
    try {
      const current = await serviceOrders.getIntake(orderId);
      setIntake(current);
      setForm(toIntakeFormData(current));
      if (current?.source === 'ai') {
        // Without the voice note the record still reads whole: its transcript stays.
        setVoiceNote(await serviceOrders.getVoiceNote(orderId).catch(() => null));
      }
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }, [serviceOrders, orderId]);

  useEffect(() => {
    void load();
  }, [load]);

  const isDirty = form !== null && !isSameIntake(form, toIntakeFormData(intake));

  /**
   * Saves the form as it is. The form is not reset from the answer: the person may have typed
   * more while it was on its way, and what they see is what they wrote.
   */
  const autosave = async () => {
    if (!form || !isDirty) {
      return true;
    }
    try {
      setIntake(await serviceOrders.saveIntake(orderId, toIntakeInput(form)));
      return true;
    } catch {
      return false;
    }
  };

  return {
    intake,
    voiceNote,
    form,
    isDirty,
    setForm,
    autosave,
  };
}
