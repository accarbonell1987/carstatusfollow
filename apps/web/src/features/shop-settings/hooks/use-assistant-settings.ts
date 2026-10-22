'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import {
  isAssistantFormDirty,
  toAssistantFormData,
  toAssistantUpdate,
  type AssistantFormData,
} from '../shop-settings.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { getErrorMessage } from '@/shared';
import type { AssistantSettings, IntakeProposal } from '@/types/entities';

/** The shop's reception assistant: its key, the owner's instructions and the "Probar" button. */
export function useAssistantSettings() {
  const { assistant } = useDomainServices();
  const [saved, setSaved] = useState<AssistantSettings | null>(null);
  const [formData, setFormData] = useState<AssistantFormData | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [sample, setSample] = useState('');
  const [trial, setTrial] = useState<IntakeProposal | null>(null);
  const [isTrying, setIsTrying] = useState(false);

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

  const store = async (change: () => Promise<AssistantSettings>, message: string) => {
    setIsSaving(true);
    try {
      const updated = await change();
      setSaved(updated);
      setFormData(toAssistantFormData(updated));
      toast.success(message);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  const save = () =>
    formData
      ? store(() => assistant.updateSettings(toAssistantUpdate(formData)), 'Asistente guardado.')
      : Promise.resolve();

  const removeKey = () =>
    saved
      ? store(
          () =>
            assistant.updateSettings({
              apiKey: null,
              instructions: saved.instructions,
              vocabulary: saved.vocabulary,
            }),
          'Clave quitada. El asistente queda apagado.'
        )
      : Promise.resolve();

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
    isDirty: saved !== null && formData !== null && isAssistantFormDirty(formData, saved),
    isSaving,
    setFormData,
    save,
    removeKey,
    sample,
    setSample,
    trial,
    isTrying,
    tryOut,
  };
}
