'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import type { AssistantPanel } from '../assistant-overview';
import {
  isAssistantFormDirty,
  toAssistantFormData,
  toAssistantUpdate,
  type AssistantFormData,
} from '../shop-settings.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { getErrorMessage } from '@/shared';
import type { AssistantSettings, IntakeProposal } from '@/types/entities';

/**
 * The assistant's page: which AI does each task (the platform's, nothing to pick), what the owner
 * tells it about the shop, and a try before anyone uses it at the counter. Each is edited in a
 * side panel: closing it drops what was typed there, and saving closes it.
 */
export function useAssistantSettings() {
  const { assistant } = useDomainServices();
  const [saved, setSaved] = useState<AssistantSettings | null>(null);
  const [formData, setFormData] = useState<AssistantFormData | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [sample, setSample] = useState('');
  const [trial, setTrial] = useState<IntakeProposal | null>(null);
  const [isTrying, setIsTrying] = useState(false);
  const [panel, setPanel] = useState<AssistantPanel | null>(null);

  useEffect(() => {
    assistant
      .getSettings()
      .then((current) => {
        setSaved(current);
        setFormData(toAssistantFormData(current));
      })
      .catch((error: unknown) => {
        toast.error(getErrorMessage(error));
      });
  }, [assistant]);

  const save = async () => {
    if (!formData) {
      return;
    }
    setIsSaving(true);
    try {
      const updated = await assistant.updateSettings(toAssistantUpdate(formData));
      setSaved(updated);
      setFormData(toAssistantFormData(updated));
      toast.success('Cambios guardados.');
      setPanel(null);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  /** Closing a panel puts back what was saved. */
  const closePanel = () => {
    if (saved) {
      setFormData(toAssistantFormData(saved));
    }
    setPanel(null);
  };

  const tryOut = async () => {
    setIsTrying(true);
    setTrial(null);
    try {
      setTrial(await assistant.tryOut(sample));
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsTrying(false);
    }
  };

  return {
    saved,
    formData,
    panel,
    openPanel: setPanel,
    closePanel,
    isDirty: saved !== null && formData !== null && isAssistantFormDirty(formData, saved),
    isSaving,
    setFormData,
    save,
    sample,
    setSample,
    trial,
    isTrying,
    tryOut,
  };
}
