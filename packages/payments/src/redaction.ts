/**
 * Strips secrets out of a provider payload before it is stored.
 *
 * §8 requires that secrets never reach a log, "not even partially". The event table is where
 * that requirement is hardest to honour, because it stores the provider's payload verbatim and
 * the provider decides its shape. A gateway that echoes back the signature it was sent, or an
 * API key, or a card fragment, puts that value in a row this module wrote — and from there into
 * whatever reads the table.
 *
 * So the module does not trust the payload. It walks it and censors anything whose key reads
 * like a credential, before persisting and before any of it could be logged.
 *
 * **Redacting, not dropping.** A censored value tells a reader the field was present and
 * deliberately hidden. A missing key reads as a provider that did not send it, which is a
 * different fact and a misleading one when diagnosing.
 */

/**
 * Fragments that make a key suspicious. Matched against the key with punctuation removed, so
 * `x-simulated-signature`, `card_number` and `apiKey` all land in the same net.
 *
 * Deliberately generous: censoring a harmless field costs a reader one lookup, while printing
 * a live credential costs considerably more.
 */
const SECRET_KEY_FRAGMENTS = [
  'password',
  'secret',
  'token',
  'signature',
  'authorization',
  'apikey',
  'accesskey',
  'privatekey',
  'credential',
  'card',
  'pan',
  'cvv',
  'cvc',
  'securitycode',
];

export const REDACTED = '[redacted]';

/** Depth limit: a payload deep enough to hit it is malformed, not something to follow further. */
const MAX_DEPTH = 12;

function normaliseKey(key: string): string {
  return key.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function isSecretKey(key: string): boolean {
  const normalised = normaliseKey(key);

  return SECRET_KEY_FRAGMENTS.some((fragment) => normalised.includes(fragment));
}

/**
 * Returns a copy with every suspicious value censored.
 *
 * The input is never mutated: the caller may still need the real payload — verifying a
 * signature needs the signature — and a redactor that quietly destroyed its argument would
 * break the very check that has to run first.
 */
export function redactSecrets(value: unknown, depth = 0): unknown {
  if (depth > MAX_DEPTH) {
    return REDACTED;
  }

  if (Array.isArray(value)) {
    return value.map((item) => redactSecrets(item, depth + 1));
  }

  if (value === null || typeof value !== 'object') {
    return value;
  }

  // Dates and other non-plain objects are returned as they are: walking them would produce a
  // shape the caller did not hand in.
  if (Object.getPrototypeOf(value) !== Object.prototype) {
    return value;
  }

  const result: Record<string, unknown> = {};

  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    result[key] = isSecretKey(key) ? REDACTED : redactSecrets(item, depth + 1);
  }

  return result;
}
