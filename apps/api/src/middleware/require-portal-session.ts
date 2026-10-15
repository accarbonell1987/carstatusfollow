import type { MiddlewareHandler } from 'hono';

import type { PortalContext } from '../domain/portal.js';
import { PortalSessionRequiredError } from '../errors.js';
import type { PortalAccessService } from '../services/portal-access.service.js';

/** Hono env for portal routes: handlers read the customer with c.get('portal'). */
export interface PortalEnv {
  Variables: { portal: PortalContext };
}

/**
 * Its own header, not Authorization: the web app's HTTP client attaches the staff token to
 * Authorization, and someone from the shop may open a customer's link on their own browser.
 */
export const PORTAL_TOKEN_HEADER = 'X-Portal-Token';

export function requirePortalSession(
  portalAccess: Pick<PortalAccessService, 'authenticate'>
): MiddlewareHandler<PortalEnv> {
  return async (c, next) => {
    const token = c.req.header(PORTAL_TOKEN_HEADER)?.trim() ?? '';
    const context = token ? await portalAccess.authenticate(token) : null;
    if (!context) {
      throw new PortalSessionRequiredError();
    }
    c.set('portal', context);
    await next();
  };
}
