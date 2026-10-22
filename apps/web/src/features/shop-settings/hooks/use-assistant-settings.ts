'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import {
  isAssistantFormDirty,
  toAssistantFormData,
  toAssistantUpdate,
  type AssistantFormData,
} from '../shop-settings.types';

import { useBrowserSpeech } from '@/hooks/use-browser-speech';
import { useDomainServices } from '@/hooks/use-domain-services';
import { useVoiceRecorder } from '@/hooks/use-voice-recorder';
import { getErrorMessage, SPEECH_SAMPLE } from '@/shared';
import type { AssistantSettings, IntakeProposal } from '@/types/entities';

/** A sample is a sentence or two: long enough to hear the shop's words. */
const VOICE_SAMPLE_SECONDS = 30;

/**
 * The shop's reception assistant: its key, the owner's instructions, who transcribes voice
 * notes, and a try of each before anyone uses it at the counter.
 */
export function useAssistantSettings() {
  const { assistant } = useDomainServices();
  const [saved, setSaved] = useState<AssistantSettings | null>(null);
  const [formData, setFormData] = useState<AssistantFormData | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [sample, setSample] = useState('');
  const [trial, setTrial] = useState<IntakeProposal | null>(null);
  const [isTrying, setIsTrying] = useState(false);
  const voiceSample = useVoiceRecorder(VOICE_SAMPLE_SECONDS);
  const [heard, setHeard] = useState<string | null>(null);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const phoneVoice = useBrowserSpeech();
  const [isLoadingVoice, setIsLoadingVoice] = useState(false);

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

  const tryTranscription = async () => {
    if (!voiceSample.recording) {
      return;
    }
    setIsTranscribing(true);
    setHeard(null);
    try {
      setHeard(await assistant.tryTranscription(voiceSample.recording));
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsTranscribing(false);
    }
  };

  /** The saved voice reads a sample: the provider's, or the phone's own. */
  const trySpeech = async () => {
    if (saved?.speech.isConfigured !== true) {
      phoneVoice.speak(SPEECH_SAMPLE);
      return;
    }
    setIsLoadingVoice(true);
    try {
      await new Audio(await assistant.trySpeech(SPEECH_SAMPLE)).play();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsLoadingVoice(false);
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
    voiceSample,
    heard,
    isTranscribing,
    tryTranscription,
    trySpeech,
    isLoadingVoice,
    canTrySpeech: saved?.speech.isConfigured === true || phoneVoice.isSupported,
  };
}
