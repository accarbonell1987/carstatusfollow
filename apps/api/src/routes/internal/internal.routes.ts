/**
 * Routes the core-platform IAM calls, not people. Kept out of the OpenAPI docs and guarded
 * by the shared internal token. The IAM posts here whenever it changes what a tenant may
 * use, so a new plan or a revoked trial applies on the next request, not after the cache,
 * and reads every shop's usage for Corehub's backoffice.
 */
import { Hono } from 'hono';

import type { EntitlementChecker } from '../../lib/entitlements.js';
import { requireInternalToken } from '../../lib/internal-token.js';
import type { UsageService } from '../../services/usage.service.js';

export interface InternalRoutesDependencies {
  entitlements?: Pick<EntitlementChecker, 'purge'> | undefined;
  usage?: Pick<UsageService, 'getSummary'> | undefined;
}

export function createInternalRoutes({ entitlements, usage }: InternalRoutesDependencies): Hono {
  const routes = new Hono();

  if (entitlements) {
    routes.post('/entitlements/purge', requireInternalToken(), async (c) => {
      const body = (await c.req.json().catch(() => ({}))) as { tenantId?: unknown };
      entitlements.purge(typeof body.tenantId === 'string' ? body.tenantId : undefined);
      return c.json({ success: true as const, data: { purged: true as const } }, 200);
    });
  }

  if (usage) {
    routes.get('/usage', requireInternalToken({ isRequired: true }), async (c) =>
      c.json({ success: true as const, data: await usage.getSummary() }, 200)
    );
  }

  return routes;
}
