/**
 * The caps of a tenant's CarStatus plan (people, orders and AI credits), as the core-platform
 * IAM keeps them: the tenant's plan, then that plan's quotas. A tenant with no subscription
 * uses CarStatus on its trial, which caps only the AI credits. Cached for a minute per
 * tenant; the IAM purges the cache when an admin edits a plan's quotas.
 *
 * Fails open, unlike the entitlements: a cap protects the platform's margin, not access, so
 * an IAM that does not answer must not lock a shop out of its own work.
 */
import { TRIAL_AI_CREDITS } from '../domain/ai-credits.js';
import { toPlanLimits, type PlanLimits } from '../domain/plan.js';

import { getInternalTokenHeaders } from './internal-token.js';

const CACHE_TTL_MS = 60_000;

/** What a tenant on its trial may use: everything but a month's AI credits. */
const TRIAL_LIMITS: PlanLimits = { aiCredits: TRIAL_AI_CREDITS };

class NotFoundAtIam extends Error {}

export interface PlanLimitsReader {
  /** Empty when the plan caps nothing or the IAM could not say. */
  getLimits: (tenantId: string) => Promise<PlanLimits>;
  /** Forgets every cached answer: the IAM names the plan it changed, not its tenants. */
  purge: () => void;
}

interface SubscriptionBody {
  planId?: unknown;
}

interface QuotasBody {
  quotas?: { resourceType?: unknown; limit?: unknown }[] | undefined;
}

export function createPlanLimitsReader({
  iamUrl,
  productId,
  now = () => Date.now(),
}: {
  iamUrl: string;
  productId: string;
  now?: (() => number) | undefined;
}): PlanLimitsReader {
  const cache = new Map<string, { limits: PlanLimits; fetchedAt: number }>();

  const fetchJson = async (path: string, query?: Record<string, string>): Promise<unknown> => {
    const url = new URL(path, iamUrl);
    for (const [key, value] of Object.entries(query ?? {})) {
      url.searchParams.set(key, value);
    }
    const response = await fetch(url, { headers: getInternalTokenHeaders() });
    if (response.status === 404) {
      throw new NotFoundAtIam(url.pathname);
    }
    if (!response.ok) {
      throw new Error(`IAM answered ${String(response.status)} for ${url.pathname}`);
    }
    return response.json();
  };

  const fetchLimits = async (tenantId: string): Promise<PlanLimits> => {
    const subscription = (await fetchJson(`/internal/tenants/${encodeURIComponent(tenantId)}`, {
      productId,
    }).catch((error: unknown) => {
      // No subscription to CarStatus: the tenant is on its trial (or an admin grant).
      if (error instanceof NotFoundAtIam) {
        return null;
      }
      throw error;
    })) as SubscriptionBody | null;
    if (subscription === null) {
      return TRIAL_LIMITS;
    }
    if (typeof subscription.planId !== 'string') {
      return {};
    }
    const body = (await fetchJson(
      `/plans/${encodeURIComponent(subscription.planId)}/quotas`
    )) as QuotasBody;
    return toPlanLimits(
      (body.quotas ?? []).flatMap((quota) =>
        typeof quota.resourceType === 'string' && typeof quota.limit === 'number'
          ? [{ resourceType: quota.resourceType, limit: quota.limit }]
          : []
      )
    );
  };

  return {
    async getLimits(tenantId) {
      const cached = cache.get(tenantId);
      if (cached && now() - cached.fetchedAt < CACHE_TTL_MS) {
        return cached.limits;
      }
      const limits = await fetchLimits(tenantId).catch((error: unknown) => {
        console.warn('Could not read the plan limits; nothing is capped for now', error);
        return {};
      });
      cache.set(tenantId, { limits, fetchedAt: now() });
      return limits;
    },
    purge() {
      cache.clear();
    },
  };
}
