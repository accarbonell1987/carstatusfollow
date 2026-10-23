import type { HttpHelpers } from '@core/core/services';

import type { StaffRole, TeamMember } from '@/types/entities';

// `type` satisfies the ServiceExtender record constraint.
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type TeamExtensions = {
  list: () => Promise<TeamMember[]>;
  /** Null takes the CarStatus role away. */
  setRole: (memberId: string, role: StaffRole | null) => Promise<TeamMember>;
};

/** The organization's people and their CarStatus role; the API asks Corehub's IAM. */
export function createTeamExtensions(http: HttpHelpers, basePath: string): TeamExtensions {
  return {
    list: () => http.get<TeamMember[]>(basePath),
    setRole: (memberId, role) =>
      http.put<TeamMember>(`${basePath}/${encodeURIComponent(memberId)}/role`, { role }),
  };
}
