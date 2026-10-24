import { LoaderCircleIcon, MicIcon, SquareIcon } from 'lucide-react';

import type { DictationControls } from '../assistant';

type DictationState = Pick<DictationControls, 'isListening' | 'isTranscribing'>;

/** What the microphone button says it will do: stop, wait for the text, or start. */
export function dictationLabel({ isListening, isTranscribing }: DictationState): string {
  if (isTranscribing) {
    return 'Pasando a texto…';
  }
  return isListening ? 'Dejar de dictar' : 'Dictar';
}

/** A square while it listens, a spinner while the text comes back, a microphone otherwise. */
export function DictationIcon({ dictation }: { dictation: DictationState }) {
  if (dictation.isTranscribing) {
    return <LoaderCircleIcon className="animate-spin" />;
  }
  return dictation.isListening ? <SquareIcon /> : <MicIcon />;
}
