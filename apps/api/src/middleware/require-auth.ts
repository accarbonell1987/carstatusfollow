import type { MiddlewareHandler } from 'hono';

import type { AuthContext, MembershipRole } from '../domain/auth.js';
import type { PlanModule } from '../domain/plan.js';
import { ForbiddenError, ModuleNotInPlanError, UnauthorizedError } from '../errors.js';
import type { AuthService } from '../services/auth.service.js';

/** Hono env for routes behind requireAuth: handlers read the caller with c.get('auth'). */
export interface AuthEnv {
  Variables: { auth: AuthContext };
}

const BEARER_PREFIX = 'Bearer ';

/** The token of an `Authorization: Bearer` header; empty when there is none. */
export function readBearerToken(header: string | undefined): string {
  return header?.startsWith(BEARER_PREFIX) ? header.slice(BEARER_PREFIX.length).trim() : '';
}

export function requireAuth(
  authService: Pick<AuthService, 'authenticate'>
): MiddlewareHandler<AuthEnv> {
  return async (c, next) => {
    const token = readBearerToken(c.req.header('Authorization'));
    const context = token ? await authService.authenticate(token) : null;
    if (!context) {
      throw new UnauthorizedError();
    }
    c.set('auth', context);
    await next();
  };
}

/** Must run after requireAuth. Owners pass every check: they run the shop. */
export function requireRole(...roles: MembershipRole[]): MiddlewareHandler<AuthEnv> {
  return async (c, next) => {
    const { role } = c.get('auth');
    if (role !== 'owner' && !roles.includes(role)) {
      throw new ForbiddenError(`Requires role: ${roles.join(', ')}`);
    }
    await next();
  };
}

/** Must run after requireAuth. The tenant's plan has to include the module, whatever the role. */
export function requireModule(module: PlanModule): MiddlewareHandler<AuthEnv> {
  return async (c, next) => {
    if (!c.get('auth').modules.includes(module)) {
      throw new ModuleNotInPlanError(module);
    }
    await next();
  };
}
