'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { useDomainServices } from '@/hooks/use-domain-services';
import { getErrorMessage } from '@/shared';
import type { CustomerNoticeSettings } from '@/types/entities';

/** The shop-wide rules for emailing customers about their orders. */
export function useCustomerNoticeSettings(isEnabled: boolean) {
  const { customerNotices } = useDomainServices();
  const [saved, setSaved] = useState<CustomerNoticeSettings | null>(null);
  const [formData, setFormData] = useState<CustomerNoticeSettings | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isEnabled) {
      return;
    }
    customerNotices
      .getSettings()
      .then((current) => {
        setSaved(current);
        setFormData(current);
      })
      .catch((error: unknown) => {
        toast.error(getErrorMessage(error));
      });
  }, [customerNotices, isEnabled]);

  const isDirty =
    saved !== null &&
    formData !== null &&
    (saved.isOnByDefault !== formData.isOnByDefault ||
      saved.statuses.length !== formData.statuses.length ||
      saved.statuses.some((status) => !formData.statuses.includes(status)));

  const save = async () => {
    if (!formData) {
      return;
    }
    setIsSaving(true);
    try {
      const updated = await customerNotices.updateSettings(formData);
      setSaved(updated);
      setFormData(updated);
      toast.success('Avisos guardados.');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  return { formData, isDirty, isSaving, setFormData, save };
}
