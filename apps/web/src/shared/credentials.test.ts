import { describe, expect, it } from 'vitest';

import { isPasswordLongEnough, looksLikeEmail } from './credentials';

describe('isPasswordLongEnough', () => {
  it('asks for eight characters, like the API', () => {
    expect(isPasswordLongEnough('1234567')).toBe(false);
    expect(isPasswordLongEnough('12345678')).toBe(true);
  });
});

describe('looksLikeEmail', () => {
  it('accepts an address with surrounding spaces and refuses one without a domain', () => {
    expect(looksLikeEmail(' ana@taller.com ')).toBe(true);
    expect(looksLikeEmail('ana@taller')).toBe(false);
    expect(looksLikeEmail('ana taller.com')).toBe(false);
  });
});
