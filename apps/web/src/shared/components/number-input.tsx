'use client';

import { Input, InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '@core/ui';
import { useLayoutEffect, useRef, type ChangeEvent, type ComponentProps } from 'react';

import { getCurrencyDecimals, getCurrencySymbol } from '../money';
import { countKeptCharacters, findCaretPosition, formatNumberTyping } from '../number-typing';

type InputProps = Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'type' | 'inputMode'>;

export interface NumberInputProps extends InputProps {
  /** The field's text, as the form keeps it ("15.000"); read it with parseOdometer or parseMoneyInput. */
  value: string;
  onChange: (value: string) => void;
  /** Digits after the comma; 0 for kilometers and guaraníes. */
  maxDecimals?: number | undefined;
  /** Written inside the field, on the right: "km", "Gs". */
  suffix?: string | undefined;
  /** Goes on the outer box, so a width covers the suffix too. */
  className?: string | undefined;
}

/**
 * A number field that writes the thousands dots while the person types ("1.500.000") and keeps
 * the caret after the digit they just typed, since the dots move it.
 */
export function NumberInput({
  value,
  onChange,
  maxDecimals = 0,
  suffix,
  className,
  ...props
}: NumberInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const pendingCaret = useRef<number | null>(null);
  const shown = formatNumberTyping(value, maxDecimals);

  useLayoutEffect(() => {
    const input = inputRef.current;
    if (pendingCaret.current === null || input === null || document.activeElement !== input) {
      return;
    }
    const caret = findCaretPosition(input.value, pendingCaret.current);
    input.setSelectionRange(caret, caret);
    pendingCaret.current = null;
  }, [shown]);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { value: typed, selectionStart } = event.target;
    pendingCaret.current = countKeptCharacters(typed, selectionStart ?? typed.length);
    onChange(formatNumberTyping(typed, maxDecimals));
  };

  const fieldProps = {
    ...props,
    ref: inputRef,
    value: shown,
    onChange: handleChange,
    inputMode: maxDecimals > 0 ? ('decimal' as const) : ('numeric' as const),
    autoComplete: 'off',
  };

  if (suffix === undefined) {
    return <Input {...fieldProps} className={className} />;
  }
  return (
    <InputGroup className={className}>
      <InputGroupInput {...fieldProps} />
      <InputGroupAddon align="inline-end">
        <InputGroupText>{suffix}</InputGroupText>
      </InputGroupAddon>
    </InputGroup>
  );
}

export interface MoneyInputProps extends Omit<NumberInputProps, 'maxDecimals' | 'suffix'> {
  /** The shop's currency: decides the decimals and the symbol on the right. */
  currency: string;
}

/** A price field: "150.000 Gs", "15.000,50 $". The form keeps the text for parseMoneyInput. */
export function MoneyInput({ currency, ...props }: MoneyInputProps) {
  return (
    <NumberInput
      {...props}
      maxDecimals={getCurrencyDecimals(currency)}
      suffix={getCurrencySymbol(currency)}
    />
  );
}
