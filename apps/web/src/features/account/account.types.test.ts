import { describe, expect, it } from 'vitest';

import { EMPTY_PASSWORD_FORM } from './account.constants';
import { getPasswordFormIssue, isProfileFormValid, toAccountUpdate } from './account.types';

const user = { id: 'user-1', name: 'Ana', email: 'ana@taller.com' };

describe('toAccountUpdate', () => {
  it('sends nothing when nothing changed, ignoring spaces and case in the email', () => {
    expect(toAccountUpdate({ name: ' Ana ', email: ' ANA@taller.com' }, user)).toEqual({});
  });

  it('sends only the fields that changed', () => {
    expect(toAccountUpdate({ name: 'Ana María', email: 'ana@taller.com' }, user)).toEqual({
      name: 'Ana María',
    });
  });
});

describe('isProfileFormValid', () => {
  it('needs a name and an email', () => {
    expect(isProfileFormValid({ name: '', email: 'ana@taller.com' })).toBe(false);
    expect(isProfileFormValid({ name: 'Ana', email: 'ana' })).toBe(false);
    expect(isProfileFormValid({ name: 'Ana', email: 'ana@taller.com' })).toBe(true);
  });
});

describe('getPasswordFormIssue', () => {
  const filled = {
    currentPassword: 'actual',
    newPassword: 'nueva-clave',
    confirmPassword: 'nueva-clave',
  };

  it('names what is missing or wrong, in the order the person fills the form', () => {
    expect(getPasswordFormIssue(EMPTY_PASSWORD_FORM)).toBe('incomplete');
    expect(getPasswordFormIssue({ ...filled, newPassword: 'corta' })).toBe('too_short');
    expect(getPasswordFormIssue({ ...filled, confirmPassword: 'otra-clave' })).toBe('mismatch');
    expect(getPasswordFormIssue(filled)).toBeNull();
  });
});
