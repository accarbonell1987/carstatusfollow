import { describe, expect, it } from 'vitest';

import { toWhatsAppNumber, whatsAppLink } from './whatsapp';

describe('toWhatsAppNumber', () => {
  it('reads the usual ways of writing an Argentine mobile', () => {
    for (const phone of [
      '11 5555-0123',
      '011 5555 0123',
      '11 15 5555 0123',
      '011-15-5555-0123',
      '+54 9 11 5555 0123',
      '+54 11 5555 0123',
      '5491155550123',
    ]) {
      expect(toWhatsAppNumber(phone), phone).toBe('5491155550123');
    }
  });

  it('handles longer area codes', () => {
    expect(toWhatsAppNumber('0351 15 555 0123')).toBe('5493515550123');
    expect(toWhatsAppNumber('2966 15 55 0123')).toBe('5492966550123');
  });

  it('keeps numbers from other countries as typed', () => {
    expect(toWhatsAppNumber('+598 99 123 456')).toBe('59899123456');
  });

  it('gives up on numbers it cannot place', () => {
    expect(toWhatsAppNumber('4555-0123')).toBeNull();
    expect(toWhatsAppNumber('sin teléfono')).toBeNull();
  });
});

describe('whatsAppLink', () => {
  it('writes the message into the link', () => {
    expect(whatsAppLink('11 5555-0123', 'Hola, ¿cómo estás?')).toBe(
      'https://wa.me/5491155550123?text=Hola%2C%20%C2%BFc%C3%B3mo%20est%C3%A1s%3F'
    );
  });

  it('lets WhatsApp ask for the contact when there is no phone', () => {
    expect(whatsAppLink(null, 'Hola')).toBe('https://wa.me/?text=Hola');
  });
});
