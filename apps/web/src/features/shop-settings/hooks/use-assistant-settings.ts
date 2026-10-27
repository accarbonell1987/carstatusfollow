'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import {
  isClaudeFormDirty,
  isVoiceFormDirty,
  missingVoiceKey,
  toAssistantFormData,
  toClaudeUpdate,
  toVoiceUpdate,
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
 * The shop's assistant in two sections saved apart: Claude (its key, the owner's instructions
 * and words) and the voice (who dictates and who reads aloud, with one OpenAI key), and a try
 * of each before anyone uses it at the counter.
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

  /** Saving one section keeps what is being typed in the other. */
  const store = async (
    change: () => Promise<AssistantSettings>,
    message: string,
    keep: (form: AssistantFormData, next: AssistantFormData) => AssistantFormData
  ) => {
    setIsSaving(true);
    try {
      const updated = await change();
      setSaved(updated);
      setFormData((current) => {
        const next = toAssistantFormData(updated);
        return current ? keep(current, next) : next;
      });
      toast.success(message);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  const keepVoice = (form: AssistantFormData, next: AssistantFormData): AssistantFormData => ({
    ...next,
    transcriptionProvider: form.transcriptionProvider,
    openAiKey: form.openAiKey,
    deepgramKey: form.deepgramKey,
    speechProvider: form.speechProvider,
    speechVoice: form.speechVoice,
  });

  const keepClaude = (form: AssistantFormData, next: AssistantFormData): AssistantFormData => ({
    ...next,
    apiKey: form.apiKey,
    instructions: form.instructions,
    vocabulary: form.vocabulary,
  });

  const saveClaude = () =>
    formData
      ? store(
          () => assistant.updateSettings(toClaudeUpdate(formData)),
          'Claude guardado.',
          keepVoice
        )
      : Promise.resolve();

  const saveVoice = () =>
    formData
      ? store(
          () => assistant.updateSettings(toVoiceUpdate(formData)),
          'Voz guardada.',
          keepClaude
        )
      : Promise.resolve();

  const removeKey = () =>
    saved
      ? store(
          () => assistant.updateSettings({ apiKey: null }),
          'Clave quitada. El asistente queda apagado.',
          keepVoice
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
    isClaudeDirty: saved !== null && formData !== null && isClaudeFormDirty(formData, saved),
    isVoiceDirty: saved !== null && formData !== null && isVoiceFormDirty(formData, saved),
    /** The key the voice section still needs before saving. */
    missingVoiceKey: saved && formData ? missingVoiceKey(formData, saved) : null,
    isSaving,
    setFormData,
    saveClaude,
    saveVoice,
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
