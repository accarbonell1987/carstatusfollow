'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

/** The part of the Web Speech API dictation uses; TypeScript's DOM types leave it out. */
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechResultEvent {
  resultIndex: number;
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function getRecognition(): SpeechRecognitionConstructor | null {
  const speechWindow = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition ?? null;
}

const MIN_SESSION_MS = 1000;

/** Spanish every browser that dictates knows. */
const FALLBACK_LANGUAGE = 'es-419';

/** The person's Spanish when the browser says it is Spanish; Latin American otherwise. */
function dictationLanguage(): string {
  return navigator.language.toLowerCase().startsWith('es') ? navigator.language : FALLBACK_LANGUAGE;
}

/**
 * What to tell the person when the browser stops dictating on its own. Without a message the
 * microphone just turns on and off. `aborted` is our own stop.
 */
const DICTATION_ERRORS: Record<string, string | null> = {
  'not-allowed': 'No pudimos usar el micrófono. Revisá el permiso del navegador.',
  'service-not-allowed': 'No pudimos usar el micrófono. Revisá el permiso del navegador.',
  'audio-capture': 'No encontramos un micrófono. Revisá que esté conectado.',
  network: 'El dictado del navegador necesita internet y no pudo conectarse. Probá de nuevo.',
  'no-speech': 'No escuchamos nada. Tocá Dictar y hablá cerca del micrófono.',
  'language-not-supported': 'Tu navegador no dicta en español. Probá con Chrome.',
  aborted: null,
};

/**
 * Dictation with the browser's own speech recognition: free, nothing is recorded, and each
 * finished phrase goes to `onText`. It listens through pauses until `stop`. Chrome, Edge and
 * Safari have it; Firefox does not.
 */
export function useSpeechDictation(onText: (text: string) => void) {
  const [isSupported, setIsSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const stoppedRef = useRef(false);
  const onTextRef = useRef(onText);
  onTextRef.current = onText;

  useEffect(() => {
    setIsSupported(getRecognition() !== null);
  }, []);

  const stop = useCallback(() => {
    stoppedRef.current = true;
    recognitionRef.current?.stop();
  }, []);

  const listen = (language: string) => {
    const Recognition = getRecognition();
    if (!Recognition) {
      return;
    }
    const recognition = new Recognition();
    recognition.lang = language;
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        if (result?.isFinal) {
          onTextRef.current(result[0].transcript.trim());
        }
      }
    };
    const startedAt = Date.now();
    // Chrome ends a continuous session after a pause: keep listening until the person stops.
    let nextLanguage: string | null = language;
    recognition.onerror = (event) => {
      // Some browsers know Spanish but not the person's country (es-PY): try the common one.
      if (event.error === 'language-not-supported' && language !== FALLBACK_LANGUAGE) {
        nextLanguage = FALLBACK_LANGUAGE;
        return;
      }
      nextLanguage = null;
      const message = DICTATION_ERRORS[event.error];
      if (message !== null) {
        toast.error(message ?? `No pudimos dictar (${event.error}). Probá de nuevo.`);
      }
    };
    recognition.onend = () => {
      recognitionRef.current = null;
      // A session that ends at once, with no error, would only end again.
      const lasted = Date.now() - startedAt > MIN_SESSION_MS;
      if (!stoppedRef.current && nextLanguage && (lasted || nextLanguage !== language)) {
        listen(nextLanguage);
        return;
      }
      setIsListening(false);
    };
    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  };

  const start = () => {
    stoppedRef.current = false;
    listen(dictationLanguage());
  };

  useEffect(() => stop, [stop]);

  return { isSupported, isListening, start, stop };
}
