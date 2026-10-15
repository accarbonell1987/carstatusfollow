'use client';

import { useState } from 'react';
import { toast } from 'sonner';

import {
  isProfileFormValid,
  toAccountUpdate,
  toProfileFormData,
  type ProfileFormData,
} from '../account.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { useStaffSession } from '@/hooks/use-staff-session';
import { getErrorMessage } from '@/shared';

/** The person's own name and email. Saving updates the session so the header follows. */
export function useProfileForm() {
  const { account } = useDomainServices();
  const { profile, updateUser } = useStaffSession();
  const [formData, setFormData] = useState<ProfileFormData>(() => toProfileFormData(profile.user));
  const [isSaving, setIsSaving] = useState(false);

  const changes = toAccountUpdate(formData, profile.user);
  const hasChanges = Object.keys(changes).length > 0;

  const save = async () => {
    setIsSaving(true);
    try {
      const saved = await account.updateProfile(changes);
      updateUser(saved);
      setFormData(toProfileFormData(saved));
      toast.success(
        changes.email
          ? 'Datos guardados. Desde ahora entrás con el email nuevo.'
          : 'Datos guardados.'
      );
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  return {
    formData,
    setFormData,
    canSave: hasChanges && isProfileFormValid(formData),
    isSaving,
    save,
  };
}
