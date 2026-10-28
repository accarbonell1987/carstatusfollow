'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { PANEL_SECTION, type AssistantPanel, type AssistantSection } from '../assistant-overview';
import {
  isClaudeFormDirty,
  isLanguageKeyMissing,
  isModelsFormDirty,
  isVoiceFormDirty,
  missingVoiceKey,
  toAssistantFormData,
  toClaudeUpdate,
  toModelsUpdate,
  toVoiceUpdate,
  type AssistantFormData,
} from '../shop-settings.types';

import { useBrowserSpeech } from '@/hooks/use-browser-speech';
import { forgetDictationProvider } from '@/hooks/use-dictation';
import { useDomainServices } from '@/hooks/use-domain-services';
import { useVoiceRecorder } from '@/hooks/use-voice-recorder';
import { getErrorMessage, SPEECH_SAMPLE } from '@/shared';
import type { AssistantSettings, IntakeProposal, LanguageProvider } from '@/types/entities';

/** A sample is a sentence or two: long enough to hear the shop's words. */
const VOICE_SAMPLE_SECONDS = 30;

/** The fields each section saves; saving one resets only its own. */
const SECTION_FIELDS = {
  claude: ['apiKey', 'instructions', 'vocabulary'],
  voice: ['transcriptionProvider', 'openAiKey', 'deepgramKey', 'speechProvider', 'speechVoice'],
  models: ['receptionProvider', 'receptionModel', 'summaryProvider', 'summaryModel', 'deepseekKey'],
} as const satisfies Record<AssistantSection, readonly (keyof AssistantFormData)[]>;

/** What is typed in the other sections stays; the saved one shows what the API kept. */
function afterSaving(
  form: AssistantFormData,
  next: AssistantFormData,
  section: AssistantSection
): AssistantFormData {
  const saved = Object.fromEntries(SECTION_FIELDS[section].map((field) => [field, next[field]]));
  return { ...form, ...saved };
}

/**
 * The shop's assistant in three sections saved apart: Claude (its key, the owner's instructions
 * and words), the voice (who dictates and who reads aloud, with one OpenAI key) and the models
 * (which AI completes the reception and which writes the summaries), and a try of each before
 * anyone uses it at the counter. Each is edited in a side panel: closing it drops what was typed
 * there, and saving closes it.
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

  /** Saving one section keeps what is being typed in the others. */
  const store = async (
    change: () => Promise<AssistantSettings>,
    message: string,
    section: AssistantSection
  ) => {
    setIsSaving(true);
    try {
      const updated = await change();
      forgetDictationProvider();
      setSaved(updated);
      setFormData((current) => {
        const next = toAssistantFormData(updated);
        return current ? afterSaving(current, next, section) : next;
      });
      toast.success(message);
      setPanel(null);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  const saveClaude = () =>
    formData
      ? store(
          () => assistant.updateSettings(toClaudeUpdate(formData)),
          'Cambios guardados.',
          'claude'
        )
      : Promise.resolve();

  const saveVoice = () =>
    formData
      ? store(() => assistant.updateSettings(toVoiceUpdate(formData)), 'Voz guardada.', 'voice')
      : Promise.resolve();

  const saveModels = () =>
    formData
      ? store(
          () => assistant.updateSettings(toModelsUpdate(formData)),
          'Modelos guardados.',
          'models'
        )
      : Promise.resolve();

  const removeKey = () =>
    saved
      ? store(
          () => assistant.updateSettings({ apiKey: null }),
          'Clave quitada. El asistente queda apagado.',
          'claude'
        )
      : Promise.resolve();

  /** Closing a panel puts back what its section had saved. */
  const closePanel = () => {
    const section = panel === null ? null : PANEL_SECTION[panel];
    if (section !== null && saved) {
      setFormData((current) =>
        current ? afterSaving(current, toAssistantFormData(saved), section) : current
      );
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
    panel,
    openPanel: setPanel,
    closePanel,
    isClaudeDirty: saved !== null && formData !== null && isClaudeFormDirty(formData, saved),
    isVoiceDirty: saved !== null && formData !== null && isVoiceFormDirty(formData, saved),
    isModelsDirty: saved !== null && formData !== null && isModelsFormDirty(formData, saved),
    /** Whether a provider the models section picked still lacks its key. */
    isKeyMissing: (provider: LanguageProvider) =>
      saved !== null && formData !== null && isLanguageKeyMissing(provider, formData, saved),
    /** The key the voice section still needs before saving. */
    missingVoiceKey: saved && formData ? missingVoiceKey(formData, saved) : null,
    isSaving,
    setFormData,
    saveClaude,
    saveVoice,
    saveModels,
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
