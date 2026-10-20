import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createEntitlementChecker } from './entitlements.js';

const withModules = (...ids: string[]) => ({
  allowed: ids.length > 0,
  modules: ids.map((id) => ({ id, source: 'plan' })),
});

describe('createEntitlementChecker', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let now: number;

  beforeEach(() => {
    now = 0;
    fetchMock = vi
      .fn()
      .mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(withModules('carstatus-workshop')),
      });
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env['INTERNAL_API_TOKEN'];
  });

  const makeChecker = () =>
    createEntitlementChecker({ iamUrl: 'http://iam:8080', productId: 'carstatus', now: () => now });

  it("asks the IAM for the tenant's CarStatus modules, sending the internal token", async () => {
    process.env['INTERNAL_API_TOKEN'] = 'secret-1';

    expect(await makeChecker().getModules('tenant-1')).toEqual(['workshop']);
    expect(fetchMock).toHaveBeenCalledWith(
      new URL('http://iam:8080/internal/tenants/tenant-1/entitlements?productId=carstatus'),
      { headers: { 'x-internal-token': 'secret-1' } }
    );
  });

  it('answers from cache within a minute and asks again after it', async () => {
    const checker = makeChecker();
    await checker.getModules('tenant-1');
    now = 59_000;
    await checker.getModules('tenant-1');
    expect(fetchMock).toHaveBeenCalledTimes(1);

    now = 61_000;
    await checker.getModules('tenant-1');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('asks again after a purge', async () => {
    const checker = makeChecker();
    await checker.getModules('tenant-1');
    checker.purge('tenant-1');
    await checker.getModules('tenant-1');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('keeps only the modules CarStatus knows', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve(withModules('carstatus-repairs', 'carstatus-workshop', 'ig-publications')),
    });

    expect(await makeChecker().getModules('tenant-1')).toEqual(['workshop', 'repairs']);
  });

  it.each([
    [
      'the IAM says no',
      () => fetchMock.mockResolvedValue({ ok: true, json: () => Promise.resolve(withModules()) }),
    ],
    ['the IAM answers an error', () => fetchMock.mockResolvedValue({ ok: false, status: 500 })],
    ['the IAM is unreachable', () => fetchMock.mockRejectedValue(new Error('ECONNREFUSED'))],
  ])('denies when %s', async (_label, arrange) => {
    arrange();
    expect(await makeChecker().getModules('tenant-1')).toEqual([]);
  });
});
