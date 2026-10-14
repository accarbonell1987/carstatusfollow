import { ServiceError } from '@core/core/errors';
import { describe, expect, it, vi } from 'vitest';

import { createSessionAuthStrategy } from './session-auth-strategy';

const tokens = { accessToken: 'access', refreshToken: 'refresh', expiresIn: 900 };

function createJsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('createSessionAuthStrategy', () => {
  it('logs in and unwraps the tokens from the envelope', async () => {
    const fetchFunction = vi
      .fn()
      .mockResolvedValue(createJsonResponse(200, { success: true, data: tokens }));
    const strategy = createSessionAuthStrategy({ baseUrl: 'http://api.test/api', fetchFunction });

    await expect(strategy.login({ email: 'owner@shop.test', password: 'secret' })).resolves.toEqual(
      tokens
    );
    expect(fetchFunction).toHaveBeenCalledWith(
      'http://api.test/api/auth/login',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ email: 'owner@shop.test', password: 'secret' }),
      })
    );
  });

  it('throws a ServiceError carrying the API error code', async () => {
    const fetchFunction = vi
      .fn()
      .mockResolvedValue(
        createJsonResponse(401, {
          success: false,
          error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' },
        })
      );
    const strategy = createSessionAuthStrategy({ baseUrl: 'http://api.test/api', fetchFunction });

    const failure = strategy.login({ email: 'owner@shop.test', password: 'wrong' });

    await expect(failure).rejects.toBeInstanceOf(ServiceError);
    await expect(failure).rejects.toMatchObject({ status: 401, code: 'INVALID_CREDENTIALS' });
  });

  it('hands staged tokens to the next token request only once', async () => {
    const strategy = createSessionAuthStrategy({
      baseUrl: 'http://api.test/api',
      fetchFunction: vi.fn(),
    });

    strategy.stageTokens(tokens);

    await expect(strategy.requestToken()).resolves.toEqual(tokens);
    await expect(strategy.requestToken()).rejects.toMatchObject({ code: 'SESSION_REQUIRED' });
  });

  it('refreshes with the stored refresh token', async () => {
    const rotated = { ...tokens, accessToken: 'access-2', refreshToken: 'refresh-2' };
    const fetchFunction = vi
      .fn()
      .mockResolvedValue(createJsonResponse(200, { success: true, data: rotated }));
    const strategy = createSessionAuthStrategy({ baseUrl: 'http://api.test/api', fetchFunction });

    await expect(strategy.refreshToken('refresh')).resolves.toEqual(rotated);
    expect(fetchFunction).toHaveBeenCalledWith(
      'http://api.test/api/auth/refresh',
      expect.objectContaining({ body: JSON.stringify({ refreshToken: 'refresh' }) })
    );
  });
});
