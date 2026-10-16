import { ValidationError } from '../errors.js';

/** Trims; an empty or missing value becomes null so the database never stores "". */
export function blankToNull(value: string | null | undefined): string | null {
  const trimmed = value?.trim() ?? '';
  return trimmed === '' ? null : trimmed;
}

/** Trims a text people must fill in; blank throws with the given message. */
export function requiredText(value: string, message: string): string {
  const text = blankToNull(value);
  if (text === null) {
    throw new ValidationError(message);
  }
  return text;
}
