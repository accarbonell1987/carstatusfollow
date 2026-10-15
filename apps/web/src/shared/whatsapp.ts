/**
 * Phones are typed the way people say them: "11 5555-0123", "011 15 5555 0123",
 * "+54 9 11 5555 0123". WhatsApp wants the international form without "+": 5491155550123.
 * The shops are Argentine, so a number without a country code is read as Argentine.
 */
const ARGENTINA = '54';
/** Argentine mobiles carry a 9 after the country code. */
const MOBILE_PREFIX = '9';
const NATIONAL_LENGTH = 10;

export function toWhatsAppNumber(phone: string): string | null {
  const hasPlus = phone.trim().startsWith('+');
  let digits = phone.replace(/\D/g, '');
  if (digits === '') {
    return null;
  }
  if (hasPlus || digits.startsWith('00')) {
    digits = digits.replace(/^00/, '');
    if (!digits.startsWith(ARGENTINA)) {
      // Another country: trust it as typed.
      return digits;
    }
  }
  if (digits.startsWith(ARGENTINA) && digits.length > NATIONAL_LENGTH + 1) {
    digits = digits.slice(ARGENTINA.length).replace(/^9/, '');
  }
  digits = digits.replace(/^0/, '');
  digits = withoutLocalMobilePrefix(digits);
  return digits.length === NATIONAL_LENGTH ? `${ARGENTINA}${MOBILE_PREFIX}${digits}` : null;
}

/**
 * "11 15 5555 0123" dials a mobile locally: the 15 after the area code is not part of the
 * number. Area codes have 2 to 4 digits, so the 15 is tried in each position.
 */
function withoutLocalMobilePrefix(digits: string): string {
  if (digits.length !== NATIONAL_LENGTH + 2) {
    return digits;
  }
  for (const areaLength of [2, 3, 4]) {
    if (digits.slice(areaLength, areaLength + 2) === '15') {
      return digits.slice(0, areaLength) + digits.slice(areaLength + 2);
    }
  }
  return digits;
}

/**
 * A link that opens WhatsApp with the message written. Without a usable phone, WhatsApp
 * asks who to send it to.
 */
export function whatsAppLink(phone: string | null, message: string): string {
  const number = phone ? toWhatsAppNumber(phone) : null;
  return `https://wa.me/${number ?? ''}?text=${encodeURIComponent(message)}`;
}
