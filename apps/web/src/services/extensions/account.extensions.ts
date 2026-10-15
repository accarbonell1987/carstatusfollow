import type { HttpHelpers } from '@core/core/services';

import type { Account, AccountUpdate, PasswordChange } from '@/types/entities';

// `type`, not `interface`: ServiceExtender requires it (.atl/webapp-architecture.md §4).
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type AccountExtensions = {
  updateProfile: (changes: AccountUpdate) => Promise<Account>;
  /** Signs out every other session; this one stays. */
  changePassword: (change: PasswordChange) => Promise<void>;
};

/** The caller's own account has no id in the path and no list: every call lives here. */
export function createAccountExtensions(http: HttpHelpers, basePath: string): AccountExtensions {
  return {
    updateProfile: (changes) => http.put<Account>(basePath, changes),
    changePassword: async (change) => {
      await http.put(`${basePath}/password`, change);
    },
  };
}
