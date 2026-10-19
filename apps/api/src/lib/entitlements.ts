/**
 * Whether a tenant may use CarStatus right now, as the core-platform IAM decides it from
 * the tenant's plan, trial and overrides. Cached for a minute per tenant so a request does
 * not cost an IAM round trip; the IAM purges the cache when it changes an entitlement.
 * Fail closed: an IAM that errors or cannot be reached means no access.
 */
import { getInternalTokenHeaders } from './internal-token.js';

const CACHE_TTL_MS = 60_000;

export interface EntitlementChecker {
  isEntitled: (tenantId: string) => Promise<boolean>;
  /** Without a tenant, forgets every cached answer. */
  purge: (tenantId?: string  ) => void;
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
  const cache = new Map<string, { isAllowed: boolean; fetchedAt: number }>();

  const fetchIsAllowed = async (tenantId: string): Promise<boolean> => {
    const url = new URL(`/internal/tenants/${encodeURIComponent(tenantId)}/entitlements`, iamUrl);
    url.searchParams.set('productId', productId);
    const response = await fetch(url, { headers: getInternalTokenHeaders() });
    if (!response.ok) {
      return false;
    }
    const body = (await response.json()) as { allowed?: unknown };
    return body.allowed === true;
  };

  return {
    async isEntitled(tenantId) {
      const cached = cache.get(tenantId);
      if (cached && now() - cached.fetchedAt < CACHE_TTL_MS) {
        return cached.isAllowed;
      }
      const isAllowed = await fetchIsAllowed(tenantId).catch(() => false);
      cache.set(tenantId, { isAllowed, fetchedAt: now() });
      return isAllowed;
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
