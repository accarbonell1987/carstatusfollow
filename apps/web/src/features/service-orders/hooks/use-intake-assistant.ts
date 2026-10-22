'use client';

import { useState } from 'react';
import { toast } from 'sonner';

import { toOpenOrderForm, type OpenOrderFormData } from '../service-orders.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { useSpeechDictation } from '@/hooks/use-speech-dictation';
import { useVoiceRecorder } from '@/hooks/use-voice-recorder';
import { appendDictation, getErrorMessage, MAX_INTAKE_PHOTOS, preparePhoto } from '@/shared';
import type { AssistantSettings } from '@/types/entities';

/**
 * "Recepción con IA": what the person writes, dictates or records and the photos they take go
 * to the assistant, and its draft comes back as the open-order form, ready to review. With a
 * transcription provider the person records a voice note; without one, the browser's own
 * dictation writes into the text box.
 */
export function useIntakeAssistant(onDraft: (form: OpenOrderFormData) => void) {
  const { assistant } = useDomainServices();
  const [isOpen, setIsOpen] = useState(false);
  const [settings, setSettings] = useState<AssistantSettings | null>(null);
  const [text, setText] = useState('');
  const [photos, setPhotos] = useState<File[]>([]);
  const [isPreparing, setIsPreparing] = useState(false);
  const recorder = useVoiceRecorder();
  const dictation = useSpeechDictation((phrase) => {
    setText((current) => appendDictation(current, phrase));
  });

  const open = () => {
    setIsOpen(true);
    // Read each time: the owner may have just loaded the key in another tab.
    assistant
      .getSettings()
      .then(setSettings)
      .catch((error: unknown) => {
        toast.error(getErrorMessage(error));
      });
  };

  const close = () => {
    setIsOpen(false);
    setText('');
    setPhotos([]);
    recorder.stop();
    recorder.clear();
    dictation.stop();
  };

  const addPhotos = (files: File[]) => {
    setPhotos((current) => [...current, ...files].slice(0, MAX_INTAKE_PHOTOS));
  };

  const removePhoto = (index: number) => {
    setPhotos((current) => current.filter((_photo, position) => position !== index));
  };

  const prepare = async () => {
    setIsPreparing(true);
    try {
      const prepared = await Promise.all(photos.map((file) => preparePhoto(file, false)));
      const draft = await assistant.createDraft({
        text,
        photos: prepared,
        audio: recorder.recording,
      });
      close();
      onDraft(toOpenOrderForm(draft, prepared));
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsPreparing(false);
    }
  };

  return {
    isOpen,
    /** Null while it loads. */
    isConfigured: settings?.isConfigured ?? null,
    /** Voice notes go to the shop's provider; without one, the browser dictates. */
    canRecord: settings?.transcription.isConfigured ?? false,
    recorder,
    dictation,
    text,
    photos,
    isPreparing,
    open,
    close,
    setText,
    addPhotos,
    removePhoto,
    prepare,
  };
}
