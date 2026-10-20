/**
 * Which parts of CarStatus a tenant may use right now, as the core-platform IAM decides it
 * from the tenant's plan, trial and overrides. Cached for a minute per tenant so a request
 * does not cost an IAM round trip; the IAM purges the cache when it changes an entitlement.
 * Fail closed: an IAM that errors or cannot be reached means no modules, so no access.
 */
import { getPlanModules, type PlanModule } from '../domain/plan.js';

import { getInternalTokenHeaders } from './internal-token.js';

const CACHE_TTL_MS = 60_000;

export interface EntitlementChecker {
  /** Empty when the tenant holds no CarStatus at all. */
  getModules: (tenantId: string) => Promise<PlanModule[]>;
  /** Without a tenant, forgets every cached answer. */
  purge: (tenantId?: string) => void;
}

interface EntitlementsBody {
  modules?: { id?: unknown }[] | undefined;
}

export function createEntitlementChecker({
  iamUrl,
  productId,
  now = () => Date.now(),
}: {
  iamUrl: string;
  productId: string;
  now?: (() => number) | undefined;
}): EntitlementChecker {
  const cache = new Map<string, { modules: PlanModule[]; fetchedAt: number }>();

  const fetchModules = async (tenantId: string): Promise<PlanModule[]> => {
    const url = new URL(`/internal/tenants/${encodeURIComponent(tenantId)}/entitlements`, iamUrl);
    url.searchParams.set('productId', productId);
    const response = await fetch(url, { headers: getInternalTokenHeaders() });
    if (!response.ok) {
      return [];
    }
    const body = (await response.json()) as EntitlementsBody;
    const ids = (body.modules ?? []).flatMap((module) =>
      typeof module.id === 'string' ? [module.id] : []
    );
    return getPlanModules(ids);
  };

  return {
    async getModules(tenantId) {
      const cached = cache.get(tenantId);
      if (cached && now() - cached.fetchedAt < CACHE_TTL_MS) {
        return cached.modules;
      }
      const modules = await fetchModules(tenantId).catch(() => []);
      cache.set(tenantId, { modules, fetchedAt: now() });
      return modules;
    },
    purge(tenantId) {
      if (tenantId === undefined) {
        cache.clear();
      } else {
        cache.delete(tenantId);
      }
    },
  };
}
