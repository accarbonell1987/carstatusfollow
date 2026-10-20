/**
 * What a CarStatus plan includes. Each part is a module of the `carstatus` product in the
 * core-platform IAM (`carstatus-{part}`); the plan, a trial or an admin grant hands them
 * out. `workshop` is the base every plan has: customers, vehicles, orders, history.
 */
export type PlanModule = 'workshop' | 'portal' | 'maintenance' | 'repairs';

export const PLAN_MODULES: readonly PlanModule[] = ['workshop', 'portal', 'maintenance', 'repairs'];

const IAM_MODULE_PREFIX = 'carstatus-';

/** The plan modules among the IAM's module ids. Ids CarStatus does not know are ignored. */
export function getPlanModules(iamModuleIds: readonly string[]): PlanModule[] {
  return PLAN_MODULES.filter((module) => iamModuleIds.includes(`${IAM_MODULE_PREFIX}${module}`));
}
