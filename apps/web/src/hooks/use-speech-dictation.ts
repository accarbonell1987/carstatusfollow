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
  abort?: (() => void) | undefined;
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
 * Dictation with the browser's own speech recognition: free, nothing is recorded, the phrase
 * being said shows in `interim` and each finished one goes to `onText`. It listens through pauses until `stop`. Chrome, Edge and
 * Safari have it; Firefox does not.
 */
export function useSpeechDictation(onText: (text: string) => void) {
  const [isSupported, setIsSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [interim, setInterim] = useState('');
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const stoppedRef = useRef(false);
  const onTextRef = useRef(onText);
  onTextRef.current = onText;

  useEffect(() => {
    setIsSupported(getRecognition() !== null);
  }, []);

  // Some browsers (Safari and Chrome on iPhone) never call onend after an error, so stopping
  // also clears the state here: the button must never stay stuck as listening.
  const stop = useCallback(() => {
    stoppedRef.current = true;
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    if (recognition?.abort) {
      recognition.abort();
    } else {
      recognition?.stop();
    }
    setIsListening(false);
    setInterim('');
  }, []);

  const listen = (language: string) => {
    const Recognition = getRecognition();
    if (!Recognition) {
      return;
    }
    const recognition = new Recognition();
    recognition.lang = language;
    recognition.continuous = true;
    // Interim results show the phrase while it is said; only final ones are appended.
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      let heard = '';
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        if (result?.isFinal) {
          onTextRef.current(result[0].transcript.trim());
        } else if (result) {
          heard += result[0].transcript;
        }
      }
      setInterim(heard.trim());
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
      if (recognitionRef.current === recognition) {
        recognitionRef.current = null;
      }
      setIsListening(false);
      setInterim('');
      const message = DICTATION_ERRORS[event.error];
      if (message !== null) {
        toast.error(message ?? `No pudimos dictar (${event.error}). Probá de nuevo.`);
      }
    };
    recognition.onend = () => {
      if (recognitionRef.current !== recognition) {
        // Stopped already, or replaced by a newer session.
        return;
      }
      recognitionRef.current = null;
      // A session that ends at once, with no error, would only end again.
      const lasted = Date.now() - startedAt > MIN_SESSION_MS;
      if (!stoppedRef.current && nextLanguage && (lasted || nextLanguage !== language)) {
        listen(nextLanguage);
        return;
      }
      setIsListening(false);
      setInterim('');
    };
    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      // start() throws when the browser is still busy with the last session.
      recognitionRef.current = null;
      setIsListening(false);
      toast.error('No pudimos usar el micrófono. Probá de nuevo.');
      return;
    }
    setIsListening(true);
  };

  const start = () => {
    stoppedRef.current = false;
    listen(dictationLanguage());
  };

  useEffect(() => stop, [stop]);

  return { isSupported, isListening, isTranscribing: false, interim, start, stop };
}
