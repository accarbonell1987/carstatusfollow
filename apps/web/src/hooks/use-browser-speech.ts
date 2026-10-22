'use client';

import { useCallback, useEffect, useState } from 'react';

/** A Spanish voice of the phone, the local one first; null lets the browser choose. */
function spanishVoice(): SpeechSynthesisVoice | null {
  const voices = speechSynthesis.getVoices().filter((voice) => voice.lang.startsWith('es'));
  const preferred = ['es-PY', 'es-AR', 'es-419', 'es-US', 'es-MX'];
  for (const lang of preferred) {
    const voice = voices.find((candidate) => candidate.lang === lang);
    if (voice) {
      return voice;
    }
  }
  return voices[0] ?? null;
}

/**
 * Reads a text aloud with the phone's own voice: free, nothing leaves the device, and how it
 * sounds depends on the phone.
 */
export function useBrowserSpeech() {
  const [isSupported, setIsSupported] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    setIsSupported('speechSynthesis' in window);
  }, []);

  const stop = useCallback(() => {
    if ('speechSynthesis' in window) {
      speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const speak = (text: string) => {
    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voice = spanishVoice();
    utterance.lang = voice?.lang ?? 'es-419';
    if (voice) {
      utterance.voice = voice;
    }
    utterance.onend = () => {
      setIsSpeaking(false);
    };
    utterance.onerror = () => {
      setIsSpeaking(false);
    };
    speechSynthesis.speak(utterance);
    setIsSpeaking(true);
  };

  // Leaving the screen stops the reading.
  useEffect(() => stop, [stop]);

  return { isSupported, isSpeaking, speak, stop };
}
