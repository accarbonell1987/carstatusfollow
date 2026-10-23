import type { StaffRole, TeamMember } from '@/types/entities';

/** What the CarStatus roles are called in the hub too (domain/product-manifest.ts in the API). */
export const roleLabels: Record<StaffRole, string> = {
  owner: 'Dueño',
  front_desk: 'Asesor',
};

/** The select's value for "no CarStatus role", since a select cannot hold null. */
export const NO_ROLE = 'none';

export const statusLabels: Record<TeamMember['status'], string | null> = {
  active: null,
  pending: 'Invitación pendiente',
  suspended: 'Suspendido en Corehub',
};
