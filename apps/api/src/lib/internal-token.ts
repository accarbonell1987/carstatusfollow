/**
 * Shared secret for service-to-service /internal calls with the core-platform IAM: the
 * same INTERNAL_API_TOKEN and `x-internal-token` header as `@core/entitlements` there.
 * Unset means local development: no header, no check. Deploys must set it, because the
 * public proxy reaches these routes too.
 */
import { createHash, timingSafeEqual } from 'node:crypto';

import type { MiddlewareHandler } from 'hono';

import { UnauthorizedError } from '../errors.js';

const INTERNAL_TOKEN_HEADER = 'x-internal-token';

function getConfiguredToken(): string | undefined {
  const token = process.env['INTERNAL_API_TOKEN'];
  return token === undefined || token === '' ? undefined : token;
}

export function getInternalTokenHeaders(): Record<string, string> {
  const token = getConfiguredToken();
  return token === undefined ? {} : { [INTERNAL_TOKEN_HEADER]: token };
}

// Hashing first gives both sides the same length, which timingSafeEqual requires.
function isSameSecret(received: string, expected: string): boolean {
  const digest = (value: string): Buffer => createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(received), digest(expected));
}

/**
 * `isRequired` closes the route when no token is configured, for routes that hand out data
 * (usage metrics of every shop): a deploy that forgot the variable must not publish them.
 */
export function requireInternalToken({ isRequired = false } = {}): MiddlewareHandler {
  return async (c, next) => {
    const expected = getConfiguredToken();
    if (expected === undefined && isRequired) {
      throw new UnauthorizedError('Internal token not configured');
    }
    if (
      expected !== undefined &&
      !isSameSecret(c.req.header(INTERNAL_TOKEN_HEADER) ?? '', expected)
    ) {
      throw new UnauthorizedError('Invalid internal token');
    }
    await next();
  };
}
