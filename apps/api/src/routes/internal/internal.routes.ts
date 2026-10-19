/**
 * Routes the core-platform IAM calls, not people. Kept out of the OpenAPI docs and guarded
 * by the shared internal token. The IAM posts here whenever it changes what a tenant may
 * use, so a new plan or a revoked trial applies on the next request, not after the cache.
 */
import { Hono } from 'hono';

import type { EntitlementChecker } from '../../lib/entitlements.js';
import { requireInternalToken } from '../../lib/internal-token.js';

export function createInternalRoutes(entitlements: Pick<EntitlementChecker, 'purge'>): Hono {
  const routes = new Hono();
  routes.use('*', requireInternalToken());

  routes.post('/entitlements/purge', async (c) => {
    const body = (await c.req.json().catch(() => ({}))) as { tenantId?: unknown };
    entitlements.purge(typeof body.tenantId === 'string' ? body.tenantId : undefined);
    return c.json({ success: true as const, data: { purged: true as const } }, 200);
  });

  return routes;
}
