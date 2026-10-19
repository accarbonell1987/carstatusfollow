import { ServiceError } from '@core/core/errors';
import { describe, expect, it, vi } from 'vitest';

import { createHubAuthStrategy } from './hub-auth-strategy';

const NOW = Date.UTC(2026, 9, 19, 12, 0, 0);

/** A JWT-shaped string whose payload expires `secondsAhead` after NOW. */
function fakeJwt(secondsAhead: number): string {
  const payload = btoa(JSON.stringify({ exp: NOW / 1000 + secondsAhead }));
  return `header.${payload}.signature`;
}

describe('createHubAuthStrategy', () => {
  it('hands the hub token to the token provider with its real lifetime', async () => {
    const token = fakeJwt(900);
    const session = { waitForToken: vi.fn().mockResolvedValue(token), requestToken: vi.fn() };
    const strategy = createHubAuthStrategy({ session, now: () => NOW });

    await expect(strategy.requestToken()).resolves.toEqual({
      accessToken: token,
      refreshToken: token,
      expiresIn: 900,
    });
  });

  it('refreshes by asking the hub for a token other than the rejected one', async () => {
    const fresh = fakeJwt(900);
    const session = { waitForToken: vi.fn().mockResolvedValue(fresh), requestToken: vi.fn() };
    const strategy = createHubAuthStrategy({ session, now: () => NOW });

    await expect(strategy.refreshToken('old-token')).resolves.toMatchObject({ accessToken: fresh });
    expect(session.requestToken).toHaveBeenCalled();
    expect(session.waitForToken).toHaveBeenCalledWith({ differentFrom: 'old-token' });
  });

  it('fails with HUB_SESSION_REQUIRED when the hub sends nothing', async () => {
    const session = { waitForToken: vi.fn().mockResolvedValue(null), requestToken: vi.fn() };
    const strategy = createHubAuthStrategy({ session });

    await expect(strategy.requestToken()).rejects.toMatchObject({
      code: 'HUB_SESSION_REQUIRED',
      status: 401,
    });
    await expect(strategy.requestToken()).rejects.toBeInstanceOf(ServiceError);
  });
});
