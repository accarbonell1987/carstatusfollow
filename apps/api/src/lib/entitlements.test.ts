import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createEntitlementChecker } from './entitlements.js';

describe('createEntitlementChecker', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let now: number;

  beforeEach(() => {
    now = 0;
    fetchMock = vi
      .fn()
      .mockResolvedValue({ ok: true, json: () => Promise.resolve({ allowed: true }) });
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env['INTERNAL_API_TOKEN'];
  });

  const makeChecker = () =>
    createEntitlementChecker({ iamUrl: 'http://iam:8080', productId: 'carstatus', now: () => now });

  it('asks the IAM whether the tenant holds CarStatus, sending the internal token', async () => {
    process.env['INTERNAL_API_TOKEN'] = 'secret-1';

    expect(await makeChecker().isEntitled('tenant-1')).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(
      new URL('http://iam:8080/internal/tenants/tenant-1/entitlements?productId=carstatus'),
      { headers: { 'x-internal-token': 'secret-1' } }
    );
  });

  it('answers from cache within a minute and asks again after it', async () => {
    const checker = makeChecker();
    await checker.isEntitled('tenant-1');
    now = 59_000;
    await checker.isEntitled('tenant-1');
    expect(fetchMock).toHaveBeenCalledTimes(1);

    now = 61_000;
    await checker.isEntitled('tenant-1');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('asks again after a purge', async () => {
    const checker = makeChecker();
    await checker.isEntitled('tenant-1');
    checker.purge('tenant-1');
    await checker.isEntitled('tenant-1');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it.each([
    [
      'the IAM says no',
      () =>
        fetchMock.mockResolvedValue({ ok: true, json: () => Promise.resolve({ allowed: false }) }),
    ],
    ['the IAM answers an error', () => fetchMock.mockResolvedValue({ ok: false, status: 500 })],
    ['the IAM is unreachable', () => fetchMock.mockRejectedValue(new Error('ECONNREFUSED'))],
  ])('denies when %s', async (_label, arrange) => {
    arrange();
    expect(await makeChecker().isEntitled('tenant-1')).toBe(false);
  });
});
