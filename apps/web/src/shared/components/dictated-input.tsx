'use client';

import { Button, cn, Input } from '@core/ui';
import type { ComponentProps } from 'react';

import { appendDictation } from '../assistant';

import { DictationIcon, dictationLabel } from './dictation-icon';

import { useDictation } from '@/hooks/use-dictation';

export interface DictatedInputProps extends Omit<
  ComponentProps<'input'>,
  'value' | 'onChange' | 'children'
> {
  value: string;
  /** The whole text after typing or after each dictated phrase is appended. */
  onChange: (value: string) => void;
}

/**
 * `DictatedTextarea` for a one-line note, such as a damage on the reception map: the same
 * microphone, at the end of the line, hidden where the browser cannot dictate and when the
 * field is read-only or disabled.
 */
export function DictatedInput({
  value,
  onChange,
  readOnly,
  disabled,
  className,
  ...inputProps
}: DictatedInputProps) {
  const dictation = useDictation((phrase) => {
    onChange(appendDictation(value, phrase));
  });
  const hasMicrophone = dictation.isSupported && readOnly !== true && disabled !== true;

  return (
    <div className="relative">
      <Input
        {...inputProps}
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
