import { isPasswordLongEnough, looksLikeEmail } from '@/shared';
import type { StaffMember, StaffMemberCreate, StaffRole } from '@/types/entities';

export type { StaffMember, StaffMemberCreate, StaffRole } from '@/types/entities';

/** What the add form edits: plain strings, so every input stays controlled. */
export interface MemberFormData {
  name: string;
  email: string;
  role: StaffRole;
  password: string;
}

/** The dialog open on the team screen, and for whom. */
export type StaffDialog =
  { kind: 'add' } | { kind: 'role' | 'password' | 'remove'; member: StaffMember } | null;

export function toStaffMemberCreate(form: MemberFormData): StaffMemberCreate {
  return {
    name: form.name.trim(),
    email: form.email.trim(),
    role: form.role,
    password: form.password,
  };
}

export function isMemberFormComplete(form: MemberFormData): boolean {
  return (
    form.name.trim() !== '' && looksLikeEmail(form.email) && isPasswordLongEnough(form.password)
  );
}

/** Owners first, then by name: who runs the shop reads at the top. */
export function sortMembers(members: StaffMember[]): StaffMember[] {
  return [...members].sort(
    (first, second) =>
      Number(second.role === 'owner') - Number(first.role === 'owner') ||
      first.name.localeCompare(second.name, 'es')
  );
}
