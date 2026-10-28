import type { HttpHelpers } from '@core/core/services';

import type { PlanUsage } from '@/types/entities';

// `type` satisfies the ServiceExtender record constraint.
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type PlanExtensions = {
  usage: () => Promise<PlanUsage>;
};

/** How much of its plan's monthly caps the shop used this month. */
export function createPlanExtensions(http: HttpHelpers, basePath: string): PlanExtensions {
  return {
    usage: () => http.get<PlanUsage>(`${basePath}/usage`),
  };
}
