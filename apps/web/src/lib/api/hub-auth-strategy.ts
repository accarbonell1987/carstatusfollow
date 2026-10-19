import type { AuthStrategy, TokenResponse } from '@core/core/auth';
import { ServiceError } from '@core/core/errors';

import type { HubSession } from './hub-session';

/**
 * Auth strategy for CarStatus inside the core-platform hub. There is no sign-in here: the
 * hub hands over its IAM token, and refreshing means asking the hub again. The token is
 * also stored as the "refresh token", so a refresh can wait for a token other than the one
 * the API just rejected.
 */
export function createHubAuthStrategy({
  session,
  now = () => Date.now(),
}: {
  session: Pick<HubSession, 'waitForToken' | 'requestToken'>;
  now?: (() => number) | undefined;
}): AuthStrategy {
  const toTokenResponse = (token: string | null): TokenResponse => {
    if (token === null) {
      throw new ServiceError('Open CarStatus from Corehub', 401, 'HUB_SESSION_REQUIRED', null);
    }
    return { accessToken: token, refreshToken: token, expiresIn: getSecondsLeft(token, now()) };
  };

  return {
    requestToken: async () => toTokenResponse(await session.waitForToken()),
    refreshToken: async (rejectedToken) => {
      session.requestToken();
      return toTokenResponse(await session.waitForToken({ differentFrom: rejectedToken }));
    },
  };
}

/** Seconds until the JWT's `exp`; a minute when it cannot be read, so it is asked for again soon. */
function getSecondsLeft(token: string, nowMs: number): number {
  try {
    const payload = JSON.parse(
      atob((token.split('.')[1] ?? '').replace(/-/g, '+').replace(/_/g, '/'))
    ) as { exp?: unknown };
    if (typeof payload.exp === 'number') {
      return Math.max(0, Math.floor(payload.exp - nowMs / 1000));
    }
  } catch {
    // Not a readable JWT: fall through to the short default.
  }
  return 60;
}
