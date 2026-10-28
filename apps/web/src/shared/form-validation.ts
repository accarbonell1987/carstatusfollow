export type FieldErrors<T> = Partial<Record<keyof T, string>>;

export const REQUIRED_MESSAGE = 'Completá este campo.';

/** A price may be left blank (it is saved as 0); only text that is not an amount is wrong. */
export const INVALID_PRICE_MESSAGE = 'Escribí un precio válido.';
