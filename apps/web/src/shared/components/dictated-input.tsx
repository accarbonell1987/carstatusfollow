'use client';

import { Button, cn, Input } from '@core/ui';
import { useRef, type ComponentProps } from 'react';

import { appendDictation } from '../assistant';

import { DictationIcon, dictationLabel } from './dictation-icon';

import { useDictation } from '@/hooks/use-dictation';
import type { DictationProfileId } from '@/shared';

export interface DictatedInputProps extends Omit<
  ComponentProps<'input'>,
  'value' | 'onChange' | 'children'
> {
  value: string;
  /** The whole text after typing or after each dictated phrase is appended. */
  onChange: (value: string) => void;
  /** The view that is dictating, so the shop's provider hears its words in context. */
  profile?: DictationProfileId;
}

/** Input types where a dictated phrase makes sense; an email, a phone or a date is typed. */
const DICTATED_TYPES = new Set(['text', 'search']);

/**
 * `DictatedTextarea` for one line of text, such as a name, a title or a damage on the
 * reception map: the same microphone, at the end of the line, hidden where the browser cannot
 * dictate, when the field is read-only or disabled, and for types that are not free text.
 */
export function DictatedInput({
  value,
  onChange,
  readOnly,
  disabled,
  className,
  profile,
  type = 'text',
  ...inputProps
}: DictatedInputProps) {
  // Two phrases can land before the next render: each appends to the text the last one left.
  const latestRef = useRef(value);
  latestRef.current = value;
  const dictation = useDictation((phrase) => {
    latestRef.current = appendDictation(latestRef.current, phrase);
    onChange(latestRef.current);
  }, profile);
  const hasMicrophone =
    dictation.isSupported && DICTATED_TYPES.has(type) && readOnly !== true && disabled !== true;

  return (
    <div className="relative w-full">
      <Input
        {...inputProps}
        type={type}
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
          className="absolute top-1/2 right-1 -translate-y-1/2"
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
