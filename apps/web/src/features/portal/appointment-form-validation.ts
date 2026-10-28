import type { AppointmentSlot } from './portal.types';

import { REQUIRED_MESSAGE, type FieldErrors } from '@/shared';

export interface AppointmentFormData {
  preferredDate: string;
  preferredSlot: AppointmentSlot;
  reason: string;
}

export function validateAppointmentRequest(
  form: AppointmentFormData,
  earliestDate: string,
  latestDate: string
): FieldErrors<AppointmentFormData> {
  return form.preferredDate === ''
    ? { preferredDate: REQUIRED_MESSAGE }
    : form.preferredDate < earliestDate || form.preferredDate > latestDate
      ? { preferredDate: 'Elegí una fecha dentro del plazo disponible.' }
      : {};
}

export function isAppointmentRequestComplete(
  form: AppointmentFormData,
  earliestDate: string,
  latestDate: string
): boolean {
  return Object.keys(validateAppointmentRequest(form, earliestDate, latestDate)).length === 0;
}
