import type { HttpHelpers } from '@core/core/services';

// `type`, not `interface`: ServiceExtender requires it (.atl/webapp-architecture.md §4).
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type StaffExtensions = {
  /** The owner sets a new password; the member is signed out everywhere. */
  resetPassword: (id: string, password: string) => Promise<void>;
};

export function createStaffExtensions(http: HttpHelpers, basePath: string): StaffExtensions {
  return {
    resetPassword: async (id, password) => {
      await http.put(`${basePath}/${id}/password`, { password });
    },
  };
}
