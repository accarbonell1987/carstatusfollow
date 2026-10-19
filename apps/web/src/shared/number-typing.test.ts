import { describe, expect, it } from 'vitest';

import { countKeptCharacters, findCaretPosition, formatNumberTyping } from './number-typing';

describe('formatNumberTyping', () => {
  it('adds thousands dots as the person types', () => {
    expect(formatNumberTyping('1', 0)).toBe('1');
    expect(formatNumberTyping('1000', 0)).toBe('1.000');
    expect(formatNumberTyping('1.0000', 0)).toBe('10.000');
    expect(formatNumberTyping('1500000', 0)).toBe('1.500.000');
  });

  it('keeps a pasted number that already has its dots', () => {
    expect(formatNumberTyping('1.500.000', 0)).toBe('1.500.000');
  });

  it('leaves a blank field blank and drops anything that is not a digit', () => {
    expect(formatNumberTyping('', 0)).toBe('');
    expect(formatNumberTyping('abc', 0)).toBe('');
    expect(formatNumberTyping('12 km', 0)).toBe('12');
  });

  it('drops leading zeros but keeps a lone zero', () => {
    expect(formatNumberTyping('0', 0)).toBe('0');
    expect(formatNumberTyping('0001500', 0)).toBe('1.500');
  });

  it('without decimals, drops the comma and what follows it', () => {
    expect(formatNumberTyping('15.000,50', 0)).toBe('15.000');
  });

  it('allows a comma and up to the currency decimals for pesos', () => {
    expect(formatNumberTyping('15000,', 2)).toBe('15.000,');
    expect(formatNumberTyping('15000,5', 2)).toBe('15.000,5');
    expect(formatNumberTyping('15.000,505', 2)).toBe('15.000,50');
    expect(formatNumberTyping(',5', 2)).toBe('0,5');
  });
});

describe('caret position', () => {
  it('stays after the same digit when a dot appears before it', () => {
    // "1000|" becomes "1.000|"
    const kept = countKeptCharacters('1000', 4);
    expect(findCaretPosition('1.000', kept)).toBe(5);
  });

  it('stays in the middle when a digit is typed there', () => {
    // "10.|500": typing "0" there gives "10.0500", shown as "100.500" with the caret after "100"
    const kept = countKeptCharacters('10.0500', 4);
    expect(findCaretPosition('100.500', kept)).toBe(3);
  });

  it('goes to the start when nothing is before it', () => {
    expect(findCaretPosition('1.000', 0)).toBe(0);
  });
});
