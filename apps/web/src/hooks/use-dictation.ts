'use client';

import { useContext, useEffect, useSyncExternalStore } from 'react';

import { useDomainServices } from '@/hooks/use-domain-services';
import { useLiveTranscription } from '@/hooks/use-live-transcription';
import { useSpeechDictation } from '@/hooks/use-speech-dictation';
import { PortalSessionContext } from '@/providers/portal-session-provider';
import type { DomainServices } from '@/services';
import type { DictationControls, DictationProfileId } from '@/shared';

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
 * The microphone of every dictated box. When the owner set a transcription provider, the
 * shop's key turns what the person says into text while they talk (`useLiveTranscription`):
 * Chrome's own dictation depends on a Google service that fails on some computers and
 * phones. Without a provider, and in the customer portal, it uses the browser's dictation.
 * The optional `profile` names the view, so the provider hears its dictation in context.
 */
export function useDictation(
  onText: (text: string) => void,
  profile?: DictationProfileId
): DictationControls {
  const { assistant } = useDomainServices();
  const isPortal = useContext(PortalSessionContext) !== null;
  const browser = useSpeechDictation(onText);
  const live = useLiveTranscription((audio) => assistant.transcribe(audio, profile), onText);
  const usesProvider = useSyncExternalStore(subscribe, getHasProvider, () => false) && !isPortal;

  useEffect(() => {
    if (!isPortal) {
      checkOnce(assistant);
    }
  }, [assistant, isPortal]);

  return usesProvider ? live : browser;
}
