'use client';

import { Button } from '@core/ui';
import { MicIcon, SquareIcon, Trash2Icon } from 'lucide-react';

import type { RecorderState } from '../assistant';

interface VoiceNoteRecorderProps {
  isSupported: boolean;
  state: RecorderState;
  seconds: number;
  maxSeconds: number;
  /** The recording, to listen to before sending. */
  url: string | null;
  isDisabled?: boolean | undefined;
  label?: string | undefined;
  onStart: () => void;
  onStop: () => void;
  onClear: () => void;
}

const clock = (seconds: number) =>
  `${String(Math.floor(seconds / 60))}:${String(seconds % 60).padStart(2, '0')}`;

/** Record, stop, listen, and record again: one voice note at a time. */
export function VoiceNoteRecorder({
  isSupported,
  state,
  seconds,
  maxSeconds,
  url,
  isDisabled,
  label = 'Grabar nota de voz',
  onStart,
  onStop,
  onClear,
}: VoiceNoteRecorderProps) {
  if (!isSupported) {
    return (
      <p className="text-muted-foreground text-sm">
        Este navegador no deja grabar audio. Escribilo o dictalo con el micrófono del teclado.
      </p>
    );
  }
  if (state === 'recording') {
    return (
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="flex items-center gap-2" aria-live="polite">
          <span className="bg-destructive size-2.5 animate-pulse rounded-full" aria-hidden />
          Grabando {clock(seconds)} de {clock(maxSeconds)}
        </span>
        <Button type="button" variant="outline" onClick={onStop}>
          <SquareIcon />
          Detener
        </Button>
      </div>
    );
  }
  if (state === 'recorded' && url) {
    return (
      <div className="flex items-center gap-2">
        <audio controls src={url} className="min-w-0 flex-1">
          <track kind="captions" />
        </audio>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Borrar la grabación"
          disabled={isDisabled}
          onClick={onClear}
        >
          <Trash2Icon />
        </Button>
      </div>
    );
  }
  return (
    <div>
      <Button type="button" variant="outline" disabled={isDisabled} onClick={onStart}>
        <MicIcon />
        {label}
      </Button>
    </div>
  );
}
