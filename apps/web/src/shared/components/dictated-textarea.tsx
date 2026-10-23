'use client';

import { Button, cn, Textarea } from '@core/ui';
import { MicIcon, SquareIcon } from 'lucide-react';
import type { ComponentProps } from 'react';

import { appendDictation } from '../assistant';

import { useSpeechDictation } from '@/hooks/use-speech-dictation';

export interface DictatedTextareaProps extends Omit<
  ComponentProps<'textarea'>,
  'value' | 'onChange' | 'children'
> {
  value: string;
  /** The whole text after typing or after each dictated phrase is appended. */
  onChange: (value: string) => void;
}

/**
 * A text box with a microphone in its corner: what the person dictates with the browser's
 * own speech recognition is appended to what they wrote. The microphone hides where the
 * browser has none and when the box is read-only or disabled, so the box behaves like a
 * plain `Textarea` everywhere else.
 */
export function DictatedTextarea({
  value,
  onChange,
  readOnly,
  disabled,
  className,
  ...textareaProps
}: DictatedTextareaProps) {
  const dictation = useSpeechDictation((phrase) => {
    onChange(appendDictation(value, phrase));
  });
  const hasMicrophone = dictation.isSupported && readOnly !== true && disabled !== true;

  return (
    <div className="relative">
      <Textarea
        {...textareaProps}
        value={value}
        readOnly={readOnly}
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
          aria-label={dictation.isListening ? 'Dejar de dictar' : 'Dictar'}
          aria-pressed={dictation.isListening}
          title={dictation.isListening ? 'Dejar de dictar' : 'Dictar'}
          onClick={dictation.isListening ? dictation.stop : dictation.start}
        >
          {dictation.isListening ? <SquareIcon /> : <MicIcon />}
        </Button>
      ) : null}
    </div>
  );
}
