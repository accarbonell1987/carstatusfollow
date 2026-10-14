import { describe, expect, it } from 'vitest';

import { generateSessionToken, hashSessionToken } from './session-token.js';

describe('session tokens', () => {
  it('generates distinct URL-safe tokens', () => {
    const first = generateSessionToken();
    expect(first).toMatch(/^[\w-]{43}$/);
    expect(generateSessionToken()).not.toBe(first);
  });

  it('hashes deterministically without returning the token', () => {
    const token = generateSessionToken();
    expect(hashSessionToken(token)).toBe(hashSessionToken(token));
    expect(hashSessionToken(token)).not.toContain(token);
  });
});
