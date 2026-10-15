'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { parseWholeNumber } from '../maintenance.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { getErrorMessage } from '@/shared';

export interface SettingsFormData {
  reminderDistanceWindow: string;
  reminderDaysWindow: string;
}

/** The two thresholds that turn an upcoming service into one to call about. */
export function useMaintenanceSettings() {
  const { maintenance } = useDomainServices();
  const [formData, setFormData] = useState<SettingsFormData | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    maintenance
      .getSettings()
      .then((settings) => {
        setFormData({
          reminderDistanceWindow: String(settings.reminderDistanceWindow),
          reminderDaysWindow: String(settings.reminderDaysWindow),
        });
      })
      .catch((error: unknown) => {
        toast.error(getErrorMessage(error));
      });
  }, [maintenance]);

  const distance = formData ? parseWholeNumber(formData.reminderDistanceWindow) : null;
  const days = formData ? parseWholeNumber(formData.reminderDaysWindow) : null;

  const save = async () => {
    if (distance === null || days === null) {
      return;
    }
    setIsSaving(true);
    try {
      await maintenance.updateSettings({
        reminderDistanceWindow: distance,
        reminderDaysWindow: days,
      });
      toast.success('Avisos actualizados.');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  return {
    formData,
    isValid: distance !== null && days !== null,
    isSaving,
    setFormData,
    save,
  };
}
