import { Hono } from 'hono';
import { describe, expect, it } from 'vitest';

import type { AuthContext, MembershipRole } from '../domain/auth.js';

import { errorHandler } from './error-handler.js';
import type { AuthEnv } from './require-auth.js';
import { requireAuth, requireModule, requireRole } from './require-auth.js';

function createTestApp(role: MembershipRole) {
  const context: AuthContext = {
    sessionId: 's-1',
    userId: 'u-1',
    shopId: 'shop-1',
    role,
    modules: ['workshop'],
  };
  const authService = {
    authenticate: (token: string) => Promise.resolve(token === 'good' ? context : null),
  };
  const app = new Hono<AuthEnv>();
  app.use('*', requireAuth(authService));
  app.get('/orders', (c) => c.json({ shopId: c.get('auth').shopId }));
  app.get('/settings', requireRole('front_desk'), (c) => c.json({ isAllowed: true }));
  app.get('/prices', requireRole('owner'), (c) => c.json({ isAllowed: true }));
  app.get('/repairs', requireModule('repairs'), (c) => c.json({ isAllowed: true }));
  app.get('/vehicles', requireModule('workshop'), (c) => c.json({ isAllowed: true }));
  app.onError(errorHandler);
  return app;
}

describe('requireAuth', () => {
  it('exposes the caller to the handler', async () => {
    const response = await createTestApp('front_desk').request('/orders', {
      headers: { Authorization: 'Bearer good' },
    });

    expect(await response.json()).toEqual({ shopId: 'shop-1' });
  });

  it('rejects a missing, malformed or unknown token', async () => {
    const app = createTestApp('front_desk');

    expect((await app.request('/orders')).status).toBe(401);
    expect((await app.request('/orders', { headers: { Authorization: 'good' } })).status).toBe(401);
    expect(
      (await app.request('/orders', { headers: { Authorization: 'Bearer bad' } })).status
    ).toBe(401);
  });
});

describe('requireRole', () => {
  it('lets a listed role through', async () => {
    const response = await createTestApp('front_desk').request('/settings', {
      headers: { Authorization: 'Bearer good' },
    });

    expect(response.status).toBe(200);
  });

  it('always lets the owner through', async () => {
    const response = await createTestApp('owner').request('/settings', {
      headers: { Authorization: 'Bearer good' },
    });

    expect(response.status).toBe(200);
  });

  it('forbids other roles', async () => {
    const response = await createTestApp('front_desk').request('/prices', {
      headers: { Authorization: 'Bearer good' },
    });

    expect(response.status).toBe(403);
  });
});

describe('requireModule', () => {
  it('lets the request through when the plan includes the module', async () => {
    const response = await createTestApp('front_desk').request('/vehicles', {
      headers: { Authorization: 'Bearer good' },
    });

    expect(response.status).toBe(200);
  });

  it('refuses it otherwise, even to the owner, naming the module', async () => {
    const response = await createTestApp('owner').request('/repairs', {
      headers: { Authorization: 'Bearer good' },
    });

    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({
      error: { code: 'MODULE_NOT_IN_PLAN', details: { module: 'repairs' } },
    });
  });
});
