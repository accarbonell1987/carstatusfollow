import { describe, expect, it } from 'vitest';

import { hasWhatsAppNumber, toWhatsAppNumber, whatsAppLink } from './whatsapp';

describe('toWhatsAppNumber', () => {
  it('reads the usual ways of writing a Paraguayan mobile', () => {
    for (const phone of [
      '0981 123 456',
      '0981-123-456',
      '0981123456',
      '981 123 456',
      '(0981) 123456',
      '+595 981 123 456',
      '+595 0981 123 456',
      '595981123456',
      '00595 981 123 456',
    ]) {
      expect(toWhatsAppNumber(phone), phone).toBe('595981123456');
    }
  });

  it('keeps numbers from other countries as typed', () => {
    expect(toWhatsAppNumber('+598 99 123 456')).toBe('59899123456');
    expect(toWhatsAppNumber('+54 9 11 5555 0123')).toBe('5491155550123');
  });

  it('gives up on numbers it cannot place', () => {
    expect(toWhatsAppNumber('021 123 456')).toBeNull();
    expect(toWhatsAppNumber('4555-0123')).toBeNull();
    expect(toWhatsAppNumber('sin teléfono')).toBeNull();
  });
});

describe('hasWhatsAppNumber', () => {
  it('tells whether the phone can open a chat directly', () => {
    expect(hasWhatsAppNumber('0981 123 456')).toBe(true);
    expect(hasWhatsAppNumber('021 123 456')).toBe(false);
    expect(hasWhatsAppNumber(null)).toBe(false);
  });
});

describe('whatsAppLink', () => {
  it('writes the message into the link', () => {
    expect(whatsAppLink('0981 123 456', 'Hola, ¿cómo estás?')).toBe(
      'https://wa.me/595981123456?text=Hola%2C%20%C2%BFc%C3%B3mo%20est%C3%A1s%3F'
    );
  });

  it('lets WhatsApp ask for the contact when there is no phone', () => {
    expect(whatsAppLink(null, 'Hola')).toBe('https://wa.me/?text=Hola');
  });
});
