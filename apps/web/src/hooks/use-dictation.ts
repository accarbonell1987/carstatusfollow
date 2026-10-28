'use client';

import { useContext, useEffect, useSyncExternalStore } from 'react';

import { useDomainServices } from '@/hooks/use-domain-services';
import { useLiveTranscription } from '@/hooks/use-live-transcription';
import { useSpeechDictation } from '@/hooks/use-speech-dictation';
import { PortalSessionContext } from '@/providers/portal-session-provider';
import type { DomainServices } from '@/services';
import type { DictationControls, DictationProfileId } from '@/shared';

// Whether the shop set a transcription provider, shared by every microphone on the page and
// asked again after a minute, so a provider chosen meanwhile reaches the open app.
const PROVIDER_CHECK_MS = 60_000;
let hasProvider = false;
let checkedAt: number | null = null;
const listeners = new Set<() => void>();

function check(assistant: DomainServices['assistant']): void {
  const now = Date.now();
  if (checkedAt !== null && now - checkedAt < PROVIDER_CHECK_MS) {
    return;
  }
  checkedAt = now;
  void assistant
    .getSettings()
    .then((settings) => {
      hasProvider = settings.transcription.isConfigured;
      listeners.forEach((listener) => {
        listener();
      });
    })
    .catch(() => {
      // Without the answer the browser's own dictation stays.
      checkedAt = null;
    });
}

/** After the owner saves the assistant: the next microphone asks again. */
export function forgetDictationProvider(): void {
  checkedAt = null;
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
      check(assistant);
    }
  }, [assistant, isPortal]);

  return usesProvider ? live : browser;
}
