export type FieldErrors<T> = Partial<Record<keyof T, string>>;

export const REQUIRED_MESSAGE = 'Completá este campo.';
