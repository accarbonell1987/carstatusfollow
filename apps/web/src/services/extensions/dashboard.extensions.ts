import type { HttpHelpers } from '@core/core/services';

import type { DashboardSummary } from '@/types/dashboard';

// `type` satisfies the ServiceExtender record constraint.
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type DashboardExtensions = {
  getSummary: () => Promise<DashboardSummary>;
};

/** Dashboard is read-only; authentication and envelope handling belong to the shared client. */
export function createDashboardExtensions(
  http: HttpHelpers,
  basePath: string
): DashboardExtensions {
  return { getSummary: () => http.get<DashboardSummary>(basePath) };
}
