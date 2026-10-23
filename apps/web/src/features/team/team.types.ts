import { NO_ROLE } from './team.constants';

import type { StaffRole } from '@/types/entities';

export type { TeamMember } from '@/types/entities';

/** The select's value back to a role: NO_ROLE, or anything unknown, is none. */
export function toStaffRole(value: string): StaffRole | null {
  return value === 'owner' || value === 'front_desk' ? value : null;
}

export function toRoleValue(role: StaffRole | null): string {
  return role ?? NO_ROLE;
}
