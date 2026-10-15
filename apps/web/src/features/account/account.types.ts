import { isPasswordLongEnough, looksLikeEmail } from '@/shared';
import type { AccountUpdate, PasswordChange, StaffProfile } from '@/types/entities';

export type { Account, AccountUpdate, PasswordChange } from '@/types/entities';

export interface ProfileFormData {
  name: string;
  email: string;
}

export interface PasswordFormData {
  currentPassword: string;
  newPassword: string;
  /** Typed twice: there is nobody to reset it if a typo slips in. */
  confirmPassword: string;
}

/** What stops the password form from being sent, so the screen can say which. */
export type PasswordFormIssue = 'incomplete' | 'too_short' | 'mismatch' | null;

export function toProfileFormData(user: StaffProfile['user']): ProfileFormData {
  return { name: user.name, email: user.email };
}

/** Only what changed goes, so an untouched email is never checked again. */
export function toAccountUpdate(form: ProfileFormData, user: StaffProfile['user']): AccountUpdate {
  const name = form.name.trim();
  const email = form.email.trim().toLowerCase();
  return {
    ...(name === user.name ? {} : { name }),
    ...(email === user.email ? {} : { email }),
  };
}

export function isProfileFormValid(form: ProfileFormData): boolean {
  return form.name.trim() !== '' && looksLikeEmail(form.email);
}

export function getPasswordFormIssue(form: PasswordFormData): PasswordFormIssue {
  if (form.currentPassword === '' || form.newPassword === '') {
    return 'incomplete';
  }
  if (!isPasswordLongEnough(form.newPassword)) {
    return 'too_short';
  }
  if (form.newPassword !== form.confirmPassword) {
    return 'mismatch';
  }
  return null;
}

export function toPasswordChange(form: PasswordFormData): PasswordChange {
  return { currentPassword: form.currentPassword, newPassword: form.newPassword };
}
