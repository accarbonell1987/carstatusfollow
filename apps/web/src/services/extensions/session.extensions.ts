import type { HttpHelpers } from '@core/core/services';

import type { StaffProfile } from '@/types/entities';

// `type`, not `interface`: ServiceExtender requires it (.atl/webapp-architecture.md §4).
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type SessionExtensions = {
  getProfile: () => Promise<StaffProfile>;
};

/**
 * The signed-in person's profile. Signing in and out happen in the core-platform hub; the
 * token reaches this app through `@/lib/api/hub-session`.
 */
export function createSessionExtensions(http: HttpHelpers, basePath: string): SessionExtensions {
  return {
    getProfile: () => http.get<StaffProfile>(`${basePath}/me`),
  };
}
