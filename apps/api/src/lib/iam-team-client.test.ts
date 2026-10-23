import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createIamTeamDirectory } from './iam-team-client.js';

describe('createIamTeamDirectory', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const directory = () => createIamTeamDirectory('http://iam:8080');
  const answer = (status: number, body: unknown = {}) =>
    fetchMock.mockResolvedValueOnce({
      ok: status < 400,
      status,
      json: () => Promise.resolve(body),
    });

  it("asks with the caller's token and reads the members", async () => {
    answer(200, {
      items: [
        {
          id: 'm1',
          email: 'a@b.c',
          fullName: 'Ana',
          role: 'User',
          status: 'active',
          productRoles: [{ id: 'r1', productId: 'carstatus', key: 'owner', name: 'Dueño' }],
        },
      ],
    });

    const members = await directory().listMembers('token-1');

    expect(fetchMock).toHaveBeenCalledWith(new URL('http://iam:8080/tenants/current/members'), {
      headers: { Authorization: 'Bearer token-1' },
    });
    expect(members[0]).toMatchObject({ id: 'm1', tenantRole: 'User', fullName: 'Ana' });
  });

  it('sends every role id with an idempotency key when replacing them', async () => {
    answer(204);

    await directory().setMemberRoles('token-1', 'm1', ['r1', 'r2']);

    const [url, init] = fetchMock.mock.calls[0] as [URL, RequestInit];
    expect(url.toString()).toBe('http://iam:8080/tenants/current/members/m1/product-roles');
    expect(init.method).toBe('PUT');
    expect(init.body).toBe(JSON.stringify({ productRoleIds: ['r1', 'r2'] }));
    const headers = init.headers as Record<string, string>;
    expect(headers['Authorization']).toBe('Bearer token-1');
    expect(headers['Idempotency-Key']).toMatch(/\S/);
  });

  it('turns the IAM refusing, not finding or failing into stable codes', async () => {
    answer(403);
    await expect(directory().listRoles('t')).rejects.toMatchObject({ code: 'TEAM_ADMIN_ONLY' });
    answer(404);
    await expect(directory().setMemberRoles('t', 'x', [])).rejects.toMatchObject({
      code: 'TEAM_MEMBER_NOT_FOUND',
    });
    answer(500);
    await expect(directory().listMembers('t')).rejects.toMatchObject({ code: 'TEAM_UNAVAILABLE' });
    fetchMock.mockRejectedValueOnce(new Error('ECONNREFUSED'));
    await expect(directory().listMembers('t')).rejects.toMatchObject({ code: 'TEAM_UNAVAILABLE' });
  });
});
