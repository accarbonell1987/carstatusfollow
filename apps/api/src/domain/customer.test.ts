import { describe, expect, it } from 'vitest';

import { phoneSearchDigits } from './customer.js';

describe('phoneSearchDigits', () => {
  it.each(['0981 123 456', '+595 981 123-456', '00595981123456', '(0981) 123.456'])(
    'reads %s as the same number',
    (search) => {
      expect(phoneSearchDigits(search)).toBe('981123456');
    }
  );

  it.each([
    ['+595 98', '98'],
    ['00595 981 1', '9811'],
    ['(+595) 0981', '981'],
  ])('leaves the country code out of the half-typed %s', (search, digits) => {
    expect(phoneSearchDigits(search)).toBe(digits);
  });

  it.each(['+5', '+595', '00595'])('keeps every number while only "%s" is typed', (search) => {
    expect(phoneSearchDigits(search)).toBe('');
  });

  it('takes part of a number, even one that looks like the country code', () => {
    expect(phoneSearchDigits('123 4')).toBe('1234');
    expect(phoneSearchDigits('595123')).toBe('595123');
  });

  it('is not a phone when it has letters or no digits', () => {
    expect(phoneSearchDigits('AB123CD')).toBeNull();
    expect(phoneSearchDigits('Ana')).toBeNull();
    expect(phoneSearchDigits('+')).toBeNull();
  });
});
