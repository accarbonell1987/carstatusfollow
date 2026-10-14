import type { HttpHelpers } from '@core/core/services';

import type { StaffProfile } from '@/types/entities';

// `type`, not `interface`: ServiceExtender requires it (.atl/webapp-architecture.md §4).
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type SessionExtensions = {
  getProfile: () => Promise<StaffProfile>;
  signOut: () => Promise<{ loggedOut: true }>;
};

/**
 * Calls that need the bearer token. Signing in and refreshing go through the auth strategy
 * in `@/lib/api` instead, because they run before there is a token.
 */
export function createSessionExtensions(http: HttpHelpers, basePath: string): SessionExtensions {
  return {
    getProfile: () => http.get<StaffProfile>(`${basePath}/me`),
    signOut: () => http.post<{ loggedOut: true }>(`${basePath}/logout`),
  };
}
