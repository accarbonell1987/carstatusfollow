'use client';

import { useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { toast } from 'sonner';

import { useDomainServices } from '@/hooks/use-domain-services';
import { useSpeechDictation } from '@/hooks/use-speech-dictation';
import { useVoiceRecorder } from '@/hooks/use-voice-recorder';
import { PortalSessionContext } from '@/providers/portal-session-provider';
import type { DomainServices } from '@/services';
import { getErrorMessage, type DictationControls } from '@/shared';

// Whether the shop set a transcription provider, asked once per page load for every microphone.
let hasProvider = false;
let checking: Promise<void> | null = null;
const listeners = new Set<() => void>();

function checkOnce(assistant: DomainServices['assistant']): void {
  checking ??= assistant
    .getSettings()
    .then((settings) => {
      hasProvider = settings.transcription.isConfigured;
      listeners.forEach((listener) => {
        listener();
      });
    })
    .catch(() => {
      // Without the answer the browser's own dictation stays.
    });
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const getHasProvider = () => hasProvider;

/**
 * The microphone of every dictated box. When the owner set a transcription provider, it
 * records and the API turns the recording into text with the shop's key: Chrome's own
 * dictation depends on a Google service that fails on some computers and phones. Without a
 * provider, and in the customer portal, it uses the browser's dictation.
 */
export function useDictation(onText: (text: string) => void): DictationControls {
  const { assistant } = useDomainServices();
  const isPortal = useContext(PortalSessionContext) !== null;
  const browser = useSpeechDictation(onText);
  const recorder = useVoiceRecorder();
  const [isTranscribing, setIsTranscribing] = useState(false);
  // The text arrives seconds later: append it to what the box holds then, not when recording ended.
  const onTextRef = useRef(onText);
  onTextRef.current = onText;
  const sentRef = useRef<Blob | null>(null);
  const usesProvider = useSyncExternalStore(subscribe, getHasProvider, () => false) && !isPortal;

  useEffect(() => {
    if (!isPortal) {
      checkOnce(assistant);
    }
  }, [assistant, isPortal]);

  const { recording, clear } = recorder;
  useEffect(() => {
    if (!recording || sentRef.current === recording) {
      return;
    }
    sentRef.current = recording;
    clear();
    setIsTranscribing(true);
    assistant
      .transcribe(recording)
      .then((text) => {
        if (text.trim() !== '') {
          onTextRef.current(text.trim());
        }
      })
      .catch((error: unknown) => {
        toast.error(getErrorMessage(error));
      })
      .finally(() => {
        setIsTranscribing(false);
      });
  }, [recording, assistant, clear]);

  if (!usesProvider) {
    return { ...browser, isTranscribing: false };
  }
  return {
    isSupported: recorder.isSupported,
    isListening: recorder.state === 'recording',
    isTranscribing,
    start: () => {
      void recorder.start();
    },
    stop: recorder.stop,
  };
}
