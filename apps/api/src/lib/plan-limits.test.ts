import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createPlanLimitsReader } from './plan-limits.js';

const answer = (body: unknown, ok = true) =>
  Promise.resolve({ ok, status: ok ? 200 : 500, json: () => Promise.resolve(body) });

describe('createPlanLimitsReader', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let now: number;

  beforeEach(() => {
    now = 0;
    fetchMock = vi.fn((url: URL) =>
      url.pathname.startsWith('/internal/tenants/')
        ? answer({ planId: 'carstatus-basic' })
        : answer({
            quotas: [
              { resourceType: 'carstatus_users', limit: 3 },
              { resourceType: 'carstatus_ai_credits', limit: 150 },
              { resourceType: 'llm_tokens', limit: 1000 },
            ],
          })
    );
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const makeReader = () =>
    createPlanLimitsReader({ iamUrl: 'http://iam:8080', productId: 'carstatus', now: () => now });

  it("reads the tenant's plan and keeps the quotas CarStatus knows", async () => {
    expect(await makeReader().getLimits('tenant-1')).toEqual({ users: 3, aiCredits: 150 });
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      new URL('http://iam:8080/internal/tenants/tenant-1?productId=carstatus'),
      expect.anything()
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      new URL('http://iam:8080/plans/carstatus-basic/quotas'),
      expect.anything()
    );
  });

  it('caps nothing when the plan has no quotas for CarStatus', async () => {
    fetchMock.mockImplementation((url: URL) =>
      url.pathname.startsWith('/internal/')
        ? answer({ planId: 'carstatus-enterprise' })
        : answer({ quotas: [] })
    );
    expect(await makeReader().getLimits('tenant-1')).toEqual({});
  });

  it('gives a tenant on its trial only the trial AI credits', async () => {
    fetchMock.mockImplementation(() =>
      Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}) })
    );
    expect(await makeReader().getLimits('tenant-1')).toEqual({ aiCredits: 100 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('fails open when the IAM does not answer', async () => {
    fetchMock.mockImplementation(() => answer({}, false));
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(await makeReader().getLimits('tenant-1')).toEqual({});
  });

  it('answers from cache within a minute, and asks again after a purge', async () => {
    const reader = makeReader();
    await reader.getLimits('tenant-1');
    now = 59_000;
    await reader.getLimits('tenant-1');
    expect(fetchMock).toHaveBeenCalledTimes(2);

    reader.purge();
    await reader.getLimits('tenant-1');
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });
});
