'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import {
  getErrorMessage,
  LIVE_DICTATION_PREVIEW_MS,
  MAX_VOICE_NOTE_SECONDS,
  shouldCloseLiveSegment,
} from '@/shared';

/** What each browser records best: Chrome and Android WebM, Safari MP4. */
const PREFERRED_TYPES = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'];

/** Below this loudness (RMS of the samples) the person is not talking. */
const SILENCE_LEVEL = 0.015;
const LEVEL_CHECK_MS = 200;
/** The first preview goes out with the first second of audio, so the text shows while they talk. */
const FIRST_PREVIEW_MS = 1000;

type Transcribe = (audio: Blob) => Promise<string>;

/** The microphone and the meter that hears the pauses, shared by every piece. */
interface LiveSession {
  stream: MediaStream;
  context: AudioContext;
  analyser: AnalyserNode;
  type: string | undefined;
  startedAt: number;
  timers: ReturnType<typeof setInterval>[];
}

/** One piece of what the person says, recorded on its own so it is a whole audio file. */
interface LiveSegment {
  id: number;
  recorder: MediaRecorder;
  chunks: Blob[];
  startedAt: number;
  lastSoundAt: number;
  /** A piece of pure silence is dropped: providers invent words for it. */
  hasSound: boolean;
  sentChunks: number;
  isPreviewing: boolean;
  /** When the last preview went out; null until the first. */
  previewedAt: number | null;
}

function pickAudioType(): string | undefined {
  return PREFERRED_TYPES.find((type) => MediaRecorder.isTypeSupported(type));
}

function loudness(analyser: AnalyserNode, samples: Float32Array<ArrayBuffer>): number {
  analyser.getFloatTimeDomainData(samples);
  let sum = 0;
  for (const sample of samples) {
    sum += sample * sample;
  }
  return Math.sqrt(sum / samples.length);
}

/**
 * Dictation the shop's provider transcribes while the person talks. The recording goes in
 * pieces cut at the pauses: every few seconds the piece so far is sent to show what it heard
 * (`interim`), and when the piece closes its final text goes to `onText`, in order. Each
 * piece is a recording of its own, so every send is a whole file the provider can read.
 */
export function useLiveTranscription(transcribe: Transcribe, onText: (text: string) => void) {
  const [isSupported, setIsSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [pending, setPending] = useState(0);
  const [interim, setInterim] = useState('');
  const sessionRef = useRef<LiveSession | null>(null);
  const segmentRef = useRef<LiveSegment | null>(null);
  const nextIdRef = useRef(0);
  // Final texts arrive in the order the pieces were said, whatever the network does.
  const queueRef = useRef<Promise<void>>(Promise.resolve());
  const heardRef = useRef(false);
  const onTextRef = useRef(onText);
  onTextRef.current = onText;
  const transcribeRef = useRef(transcribe);
  transcribeRef.current = transcribe;

  useEffect(() => {
    setIsSupported(
      typeof MediaRecorder !== 'undefined' &&
        'mediaDevices' in navigator &&
        typeof AudioContext !== 'undefined'
    );
  }, []);

  const finish = useCallback((segment: LiveSegment, audio: Blob) => {
    setPending((count) => count + 1);
    const text = transcribeRef.current(audio).catch((error: unknown) => {
      toast.error(getErrorMessage(error));
      return '';
    });
    queueRef.current = queueRef.current.then(async () => {
      const said = (await text).trim();
      if (said !== '') {
        heardRef.current = true;
        onTextRef.current(said);
      }
      if (segmentRef.current?.id !== segment.id) {
        setInterim('');
      }
      setPending((count) => count - 1);
    });
  }, []);

  const closeSegment = useCallback(
    (then: () => void) => {
      const segment = segmentRef.current;
      if (!segment) {
        then();
        return;
      }
      segmentRef.current = null;
      segment.recorder.onstop = () => {
        if (segment.hasSound && segment.chunks.length > 0) {
          finish(segment, new Blob(segment.chunks, { type: segment.recorder.mimeType }));
        }
        then();
      };
      segment.recorder.stop();
    },
    [finish]
  );

  const openSegment = useCallback(() => {
    const session = sessionRef.current;
    if (!session) {
      return;
    }
    const recorder = new MediaRecorder(
      session.stream,
      session.type ? { mimeType: session.type } : undefined
    );
    const now = Date.now();
    const segment: LiveSegment = {
      id: (nextIdRef.current += 1),
      recorder,
      chunks: [],
      startedAt: now,
      lastSoundAt: now,
      hasSound: false,
      sentChunks: 0,
      isPreviewing: false,
      previewedAt: null,
    };
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        segment.chunks.push(event.data);
      }
    };
    segmentRef.current = segment;
    // Small slices, so a preview can send what was said up to a second ago.
    recorder.start(1000);
  }, []);

  const release = useCallback(() => {
    const session = sessionRef.current;
    sessionRef.current = null;
    if (!session) {
      return;
    }
    session.timers.forEach((timer) => {
      clearInterval(timer);
    });
    session.stream.getTracks().forEach((track) => {
      track.stop();
    });
    void session.context.close();
  }, []);

  const stop = useCallback(() => {
    if (!sessionRef.current) {
      return;
    }
    setIsListening(false);
    const session = sessionRef.current;
    session.timers.forEach((timer) => {
      clearInterval(timer);
    });
    closeSegment(() => {
      release();
      void queueRef.current.then(() => {
        if (!heardRef.current) {
          toast.error('No escuchamos nada. Tocá el micrófono y hablá cerca del teléfono.');
        }
      });
    });
  }, [closeSegment, release]);

  const preview = useCallback(() => {
    const segment = segmentRef.current;
    if (
      !segment?.hasSound ||
      segment.isPreviewing ||
      segment.chunks.length === segment.sentChunks
    ) {
      return;
    }
    const now = Date.now();
    // Only while the person is talking: a pause is about to close the piece anyway.
    if (now - segment.lastSoundAt > LIVE_DICTATION_PREVIEW_MS) {
      return;
    }
    if (segment.previewedAt !== null && now - segment.previewedAt < LIVE_DICTATION_PREVIEW_MS) {
      return;
    }
    segment.previewedAt = now;
    segment.isPreviewing = true;
    segment.sentChunks = segment.chunks.length;
    const audio = new Blob(segment.chunks, { type: segment.recorder.mimeType });
    transcribeRef
      .current(audio)
      .then((text) => {
        if (segmentRef.current?.id === segment.id) {
          setInterim(text.trim());
        }
      })
      .catch(() => {
        // A preview that fails is only a preview: the final text still comes.
      })
      .finally(() => {
        segment.isPreviewing = false;
      });
  }, []);

  const start = async () => {
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      toast.error('No pudimos usar el micrófono. Revisá el permiso del navegador.');
      return;
    }
    const context = new AudioContext();
    // Created after awaiting the microphone, the context can start suspended (Safari, or a
    // browser that no longer counts the tap): suspended, the meter hears only silence.
    void context.resume().catch(() => undefined);
    const analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    context.createMediaStreamSource(stream).connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    const session: LiveSession = {
      stream,
      context,
      analyser,
      type: pickAudioType(),
      startedAt: Date.now(),
      timers: [],
    };
    sessionRef.current = session;
    heardRef.current = false;
    setInterim('');
    openSegment();
    setIsListening(true);

    session.timers.push(
      setInterval(() => {
        const segment = segmentRef.current;
        if (!segment) {
          return;
        }
        const now = Date.now();
        // A context that is not running cannot measure: count it as talking, not as silence.
        if (context.state !== 'running' || loudness(analyser, samples) > SILENCE_LEVEL) {
          segment.lastSoundAt = now;
          segment.hasSound = true;
        }
        if (now - session.startedAt >= MAX_VOICE_NOTE_SECONDS * 1000) {
          stop();
          return;
        }
        if (shouldCloseLiveSegment(now - segment.startedAt, now - segment.lastSoundAt)) {
          closeSegment(openSegment);
        }
      }, LEVEL_CHECK_MS),
      setInterval(preview, FIRST_PREVIEW_MS)
    );
  };

  // Leaving the screen mid-dictation releases the microphone.
  useEffect(
    () => () => {
      segmentRef.current?.recorder.stop();
      segmentRef.current = null;
      release();
    },
    [release]
  );

  return {
    isSupported,
    isListening,
    isTranscribing: !isListening && pending > 0,
    interim,
    start: () => {
      void start();
    },
    stop,
  };
}
