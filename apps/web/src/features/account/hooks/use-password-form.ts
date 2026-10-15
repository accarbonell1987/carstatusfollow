'use client';

import { useState } from 'react';
import { toast } from 'sonner';

import { EMPTY_PASSWORD_FORM } from '../account.constants';
import { getPasswordFormIssue, toPasswordChange, type PasswordFormData } from '../account.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { getErrorMessage } from '@/shared';

/** Changing your own password, with the current one as proof. */
export function usePasswordForm() {
  const { account } = useDomainServices();
  const [formData, setFormData] = useState<PasswordFormData>(EMPTY_PASSWORD_FORM);
  const [isSaving, setIsSaving] = useState(false);
  const issue = getPasswordFormIssue(formData);

  const save = async () => {
    if (issue !== null) {
      return;
    }
    setIsSaving(true);
    try {
      await account.changePassword(toPasswordChange(formData));
      setFormData(EMPTY_PASSWORD_FORM);
      toast.success('Contraseña cambiada. Cerramos tus sesiones en otros dispositivos.');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  return { formData, setFormData, issue, isSaving, save };
}
