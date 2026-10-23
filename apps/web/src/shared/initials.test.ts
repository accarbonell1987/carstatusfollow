import { describe, expect, it } from 'vitest';

import { getInitials } from './initials';

describe('getInitials', () => {
  it('takes the first letter of the first and last words', () => {
    expect(getInitials('Juan Pérez')).toBe('JP');
    expect(getInitials('María del Carmen Pérez')).toBe('MP');
  });

  it('gives one letter for a single word and a question mark for none', () => {
    expect(getInitials('Taller')).toBe('T');
    expect(getInitials('   ')).toBe('?');
  });

  it('writes the letters in upper case whatever the name does', () => {
    expect(getInitials('ana lópez')).toBe('AL');
  });
});
