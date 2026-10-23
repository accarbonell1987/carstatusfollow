/**
 * Phones are typed the way people say them: "0981 123 456", "(0981) 123456",
 * "+595 981 123 456". WhatsApp wants the international form without "+": 595981123456.
 * The shops are Paraguayan, so a number without a country code is read as Paraguayan.
 */
const PARAGUAY = '595';
/** A Paraguayan mobile without its leading 0: 9 digits starting with 9 (981 123 456). */
const MOBILE = /^9\d{8}$/;

export function toWhatsAppNumber(phone: string): string | null {
  const hasPlus = phone.trim().startsWith('+');
  let digits = phone.replace(/\D/g, '');
  if (digits === '') {
    return null;
  }
  if (hasPlus || digits.startsWith('00')) {
    digits = digits.replace(/^00/, '');
    if (!digits.startsWith(PARAGUAY)) {
      // Another country: trust it as typed.
      return digits;
    }
  }
  if (digits.startsWith(PARAGUAY)) {
    digits = digits.slice(PARAGUAY.length);
  }
  digits = digits.replace(/^0/, '');
  // Landlines (021 123 456) have no WhatsApp: the person picks the contact instead.
  return MOBILE.test(digits) ? `${PARAGUAY}${digits}` : null;
}

/** Whether the link opens the customer's chat directly, or WhatsApp has to ask who. */
export function hasWhatsAppNumber(phone: string | null): boolean {
  return phone !== null && toWhatsAppNumber(phone) !== null;
}

/**
 * A link that opens WhatsApp with the message written. Without a usable phone, WhatsApp
 * asks who to send it to.
 */
export function whatsAppLink(phone: string | null, message: string): string {
  const number = phone ? toWhatsAppNumber(phone) : null;
  return `https://wa.me/${number ?? ''}?text=${encodeURIComponent(message)}`;
}
