import { describe, expect, it } from 'vitest';

import { toSender } from './smtp-mailer.js';

describe('toSender', () => {
  it('keeps the platform address and shows the shop name', () => {
    expect(toSender('CarStatus <no-reply@guay.pro>', 'Taller CBEN')).toEqual({
      name: 'Taller CBEN',
      address: 'no-reply@guay.pro',
    });
  });

  it('accepts a bare address as the configured sender', () => {
    expect(toSender('no-reply@guay.pro', 'Taller CBEN')).toEqual({
      name: 'Taller CBEN',
      address: 'no-reply@guay.pro',
    });
  });

  it('keeps the configured sender as is without a shop name', () => {
    expect(toSender('CarStatus <no-reply@guay.pro>', undefined)).toBe(
      'CarStatus <no-reply@guay.pro>'
    );
  });
});
