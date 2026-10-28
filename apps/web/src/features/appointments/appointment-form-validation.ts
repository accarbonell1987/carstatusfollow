import { REQUIRED_MESSAGE, type FieldErrors } from '@/shared';

export interface ConfirmationFormData {
  date: string;
  time: string;
  message: string;
}

export function validateConfirmationForm(
  form: ConfirmationFormData,
  today: string
): FieldErrors<ConfirmationFormData> {
  return {
    ...(form.date === '' || form.date < today
      ? { date: form.date === '' ? REQUIRED_MESSAGE : 'Elegí una fecha de hoy en adelante.' }
      : {}),
    ...(!form.time ? { time: REQUIRED_MESSAGE } : {}),
  };
}

export function isConfirmationFormComplete(form: ConfirmationFormData, today: string): boolean {
  return Object.keys(validateConfirmationForm(form, today)).length === 0;
}
