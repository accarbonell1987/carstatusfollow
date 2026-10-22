'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { MAX_VOICE_NOTE_SECONDS, type RecorderState } from '@/shared';

/** What each browser records best: Chrome and Android WebM, Safari MP4. */
const PREFERRED_TYPES = [
  'audio/webm;codecs=opus',
  'audio/mp4',
  'audio/ogg;codecs=opus',
  'audio/webm',
];

function pickAudioType(): string | undefined {
  return PREFERRED_TYPES.find((type) => MediaRecorder.isTypeSupported(type));
}

/**
 * Records a voice note with the phone's microphone, up to a limit, and keeps it to listen to
 * before sending. The microphone is released as soon as recording stops.
 */
export function useVoiceRecorder(maxSeconds = MAX_VOICE_NOTE_SECONDS) {
  const [isSupported, setIsSupported] = useState(false);
  const [state, setState] = useState<RecorderState>('idle');
  const [seconds, setSeconds] = useState(0);
  const [recording, setRecording] = useState<Blob | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Read after mounting: the server render knows nothing about microphones.
  useEffect(() => {
    setIsSupported(typeof MediaRecorder !== 'undefined' && 'mediaDevices' in navigator);
  }, []);

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const stop = useCallback(() => {
    stopTimer();
    if (recorderRef.current?.state === 'recording') {
      recorderRef.current.stop();
    }
  }, []);

  const start = async () => {
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      toast.error('No pudimos usar el micrófono. Revisá el permiso del navegador.');
      return;
    }
    const type = pickAudioType();
    const recorder = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    const chunks: Blob[] = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        chunks.push(event.data);
      }
    };
    recorder.onstop = () => {
      stream.getTracks().forEach((track) => {
        track.stop();
      });
      // Some browsers leave mimeType empty; the type asked for is the next best guess.
      const recorded = recorder.mimeType === '' ? (type ?? 'audio/webm') : recorder.mimeType;
      const blob = new Blob(chunks, { type: recorded });
      setRecording(blob);
      setUrl(URL.createObjectURL(blob));
      setState('recorded');
    };
    recorderRef.current = recorder;
    recorder.start();
    setSeconds(0);
    setState('recording');
    let elapsed = 0;
    timerRef.current = setInterval(() => {
      elapsed += 1;
      setSeconds(elapsed);
      if (elapsed >= maxSeconds) {
        stop();
      }
    }, 1000);
  };

  const clear = () => {
    if (url) {
      URL.revokeObjectURL(url);
    }
    setRecording(null);
    setUrl(null);
    setSeconds(0);
    setState('idle');
  };

  // Leaving the screen mid-recording releases the microphone.
  useEffect(() => stop, [stop]);

  useEffect(
    () => () => {
      if (url) {
        URL.revokeObjectURL(url);
      }
    },
    [url]
  );

  return { isSupported, state, seconds, maxSeconds, recording, url, start, stop, clear };
}
