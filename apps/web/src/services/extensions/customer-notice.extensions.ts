import type { HttpHelpers } from '@core/core/services';

import type { CustomerNoticeSettings } from '@/types/entities';

// `type`, not `interface`: ServiceExtender requires it (.atl/webapp-architecture.md §4).
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type CustomerNoticeExtensions = {
  getSettings: () => Promise<CustomerNoticeSettings>;
  updateSettings: (settings: CustomerNoticeSettings) => Promise<CustomerNoticeSettings>;
};

/** The shop's notice settings; each order's notices live with the order. */
export function createCustomerNoticeExtensions(
  http: HttpHelpers,
  basePath: string
): CustomerNoticeExtensions {
  return {
    getSettings: () => http.get<CustomerNoticeSettings>(`${basePath}/settings`),
    updateSettings: (settings) =>
      http.put<CustomerNoticeSettings>(`${basePath}/settings`, settings),
  };
}
