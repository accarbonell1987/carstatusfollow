import { describe, expect, it } from 'vitest';

import {
  validateAppointmentRequest,
  isAppointmentRequestComplete,
} from './appointment-form-validation';

const form = { preferredDate: '', preferredSlot: 'morning' as const, reason: '' };

describe('validateAppointmentRequest', () => {
  it('requires a date within the allowed range', () => {
    expect(validateAppointmentRequest(form, '2026-10-28', '2026-11-28')).toEqual({
      preferredDate: 'Completá este campo.',
    });
    expect(
      validateAppointmentRequest(
        { ...form, preferredDate: '2026-10-27' },
        '2026-10-28',
        '2026-11-28'
      )
    ).toHaveProperty('preferredDate');
    expect(
      validateAppointmentRequest(
        { ...form, preferredDate: '2026-11-29' },
        '2026-10-28',
        '2026-11-28'
      )
    ).toHaveProperty('preferredDate');
  });

  it('preserves a valid date with optional reason empty', () => {
    const valid = { ...form, preferredDate: '2026-10-28' };
    expect(validateAppointmentRequest(valid, '2026-10-28', '2026-11-28')).toEqual({});
    expect(isAppointmentRequestComplete(valid, '2026-10-28', '2026-11-28')).toBe(true);
  });
});
