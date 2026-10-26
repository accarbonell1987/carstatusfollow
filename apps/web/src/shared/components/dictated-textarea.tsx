'use client';

import { Button, cn, Textarea } from '@core/ui';
import { useRef, type ComponentProps } from 'react';

import { appendDictation } from '../assistant';

import { DictationIcon, dictationLabel } from './dictation-icon';

import { useDictation } from '@/hooks/use-dictation';
import type { DictationProfileId } from '@/shared';

export interface DictatedTextareaProps extends Omit<
  ComponentProps<'textarea'>,
  'value' | 'onChange' | 'children'
> {
  value: string;
  /** The whole text after typing or after each dictated phrase is appended. */
  onChange: (value: string) => void;
  /** The view that is dictating, so the shop's provider hears its words in context. */
  profile?: DictationProfileId;
}

/**
 * A text box with a microphone in its corner: what the person dictates shows in the box while
 * they talk and is appended to what they wrote (`useDictation`: the shop's provider or the
 * browser's own speech recognition). The microphone hides where the
 * browser has none and when the box is read-only or disabled, so the box behaves like a
 * plain `Textarea` everywhere else.
 */
export function DictatedTextarea({
  value,
  onChange,
  readOnly,
  disabled,
  className,
  profile,
  ...textareaProps
}: DictatedTextareaProps) {
  // Two phrases can land before the next render: each appends to the text the last one left.
  const latestRef = useRef(value);
  latestRef.current = value;
  const dictation = useDictation((phrase) => {
    latestRef.current = appendDictation(latestRef.current, phrase);
    onChange(latestRef.current);
  }, profile);
  const hasMicrophone = dictation.isSupported && readOnly !== true && disabled !== true;

  return (
    <div className="relative">
      <Textarea
        {...textareaProps}
        value={dictation.interim === '' ? value : appendDictation(value, dictation.interim)}
        // What it hears shows in the box while the person talks; typing waits until they stop.
        readOnly={readOnly === true || dictation.isListening}
        disabled={disabled}
        className={cn(hasMicrophone && 'pr-11', className)}
        onChange={(event) => {
          onChange(event.target.value);
        }}
      />
      {hasMicrophone ? (
        <Button
          type="button"
          variant={dictation.isListening ? 'secondary' : 'ghost'}
          size="icon-sm"
          className="absolute right-1.5 bottom-1.5"
          aria-label={dictationLabel(dictation)}
          aria-pressed={dictation.isListening}
          title={dictationLabel(dictation)}
          disabled={dictation.isTranscribing}
          onClick={dictation.isListening ? dictation.stop : dictation.start}
        >
          <DictationIcon dictation={dictation} />
        </Button>
      ) : null}
    </div>
  );
}
