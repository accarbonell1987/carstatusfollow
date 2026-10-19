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

    const response = await createInternalRoutes({ purge }).request(
      '/entitlements/purge',
      purgeRequest()
    );

    expect(response.status).toBe(200);
    expect(purge).toHaveBeenCalledWith('tenant-1');
  });

  it('rejects a call without the internal token when one is configured', async () => {
    process.env['INTERNAL_API_TOKEN'] = 'secret-1';
    const purge = vi.fn();
    const routes = createInternalRoutes({ purge });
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
