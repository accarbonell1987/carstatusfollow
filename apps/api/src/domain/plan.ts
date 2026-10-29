import { addMonths, type CalendarDate } from './maintenance.js';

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

/**
 * What a plan caps, as resources CarStatus declares in its manifest: the IAM keeps each
 * plan's limit against the key and CarStatus counts. A plan without a quota for a resource
 * does not cap it (Enterprise).
 */
export const PLAN_RESOURCES = {
  /** People who may use CarStatus in the shop; never resets. */
  users: 'carstatus_users',
  /** Orders opened in a calendar month of the shop's timezone. */
  orders: 'carstatus_orders',
  /** AI credits spent in a calendar month of the shop's timezone (domain/ai-credits.ts). */
  aiCredits: 'carstatus_ai_credits',
} as const;

export type PlanResource = keyof typeof PLAN_RESOURCES;

/** The tenant's caps; a resource left out is unlimited. */
export type PlanLimits = Partial<Record<PlanResource, number>>;

/** The caps among the quotas the IAM keeps for a plan. Keys CarStatus does not know are ignored. */
export function toPlanLimits(
  quotas: readonly { resourceType: string; limit: number }[]
): PlanLimits {
  const limits: PlanLimits = {};
  for (const [resource, key] of Object.entries(PLAN_RESOURCES) as [PlanResource, string][]) {
    const quota = quotas.find((candidate) => candidate.resourceType === key);
    if (quota) {
      limits[resource] = quota.limit;
    }
  }
  return limits;
}

/** How much of a monthly cap the shop used; `limit` null when the plan does not cap it. */
export interface PlanAllowance {
  used: number;
  limit: number | null;
  /** The first day of the next month, when the count starts over. */
  resetsOn: CalendarDate;
}

/** The calendar month `today` falls in: its first day and the next month's first day. */
export function monthOf(today: CalendarDate): { start: CalendarDate; next: CalendarDate } {
  const start = `${today.slice(0, 7)}-01`;
  return { start, next: addMonths(start, 1) };
}
