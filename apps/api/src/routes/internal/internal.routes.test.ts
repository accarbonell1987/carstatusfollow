import { afterEach, describe, expect, it, vi } from 'vitest';

import { createInternalRoutes } from './internal.routes.js';

describe('POST /entitlements/purge', () => {
  afterEach(() => {
    delete process.env['INTERNAL_API_TOKEN'];
  });

  const purgeRequest = (headers: Record<string, string> = {}) => ({
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify({ tenantId: 'tenant-1', productId: 'carstatus' }),
  });

  it('forgets the cached answer for the tenant the IAM names', async () => {
    const purge = vi.fn();

    const response = await createInternalRoutes({ entitlements: { purge } }).request(
      '/entitlements/purge',
      purgeRequest()
    );

    expect(response.status).toBe(200);
    expect(purge).toHaveBeenCalledWith('tenant-1');
  });

  it('rejects a call without the internal token when one is configured', async () => {
    process.env['INTERNAL_API_TOKEN'] = 'secret-1';
    const purge = vi.fn();
    const routes = createInternalRoutes({ entitlements: { purge } });
    routes.onError((error, c) => c.json({ code: error.name }, 401));

    const missing = await routes.request('/entitlements/purge', purgeRequest());
    const valid = await routes.request(
      '/entitlements/purge',
      purgeRequest({ 'x-internal-token': 'secret-1' })
    );

    expect(missing.status).toBe(401);
    expect(valid.status).toBe(200);
    expect(purge).toHaveBeenCalledTimes(1);
  });
});

describe('GET /usage', () => {
  afterEach(() => {
    delete process.env['INTERNAL_API_TOKEN'];
  });

  const summary = { generatedAt: new Date('2026-10-20T10:00:00Z'), shops: [] };

  it('hands the summary to a caller with the internal token', async () => {
    process.env['INTERNAL_API_TOKEN'] = 'secret-1';
    const getSummary = vi.fn().mockResolvedValue(summary);

    const response = await createInternalRoutes({ usage: { getSummary } }).request('/usage', {
      headers: { 'x-internal-token': 'secret-1' },
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      success: true,
      data: { generatedAt: '2026-10-20T10:00:00.000Z', shops: [] },
    });
  });

  it('stays closed when no internal token is configured, unlike the purge', async () => {
    const getSummary = vi.fn().mockResolvedValue(summary);
    const routes = createInternalRoutes({ usage: { getSummary } });
    routes.onError((error, c) => c.json({ code: error.name }, 401));

    const response = await routes.request('/usage');

    expect(response.status).toBe(401);
    expect(getSummary).not.toHaveBeenCalled();
  });
});
