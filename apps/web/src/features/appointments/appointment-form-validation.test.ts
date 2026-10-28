import { describe, expect, it } from 'vitest';

import {
  validateConfirmationForm,
  isConfirmationFormComplete,
} from './appointment-form-validation';

describe('validateConfirmationForm', () => {
  it('requires a current or future date and a time', () => {
    expect(validateConfirmationForm({ date: '', time: '', message: '' }, '2026-10-28')).toEqual({
      date: 'Completá este campo.',
      time: 'Completá este campo.',
    });
    expect(
      validateConfirmationForm({ date: '2026-10-27', time: '10:00', message: '' }, '2026-10-28')
    ).toHaveProperty('date');
  });

  it('preserves a valid confirmation with an empty optional message', () => {
    const form = { date: '2026-10-28', time: '10:00', message: '' };
    expect(validateConfirmationForm(form, '2026-10-28')).toEqual({});
    expect(isConfirmationFormComplete(form, '2026-10-28')).toBe(true);
  });
});
