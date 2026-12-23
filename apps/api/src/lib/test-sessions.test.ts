import { describe, expect, it } from 'vitest';

import { getTestIdentity, TEST_SHOPS, verifyTestSession } from './test-sessions.js';

const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
const tokenFor = (sub: string, signature = 'test-session') =>
  [encode({ alg: 'none' }), encode({ sub, exp: 4102444800 }), signature].join('.');

describe('test sessions', () => {
  it('puts each person in their own shop', async () => {
    const ownerA = await verifyTestSession(tokenFor('owner-a'));
    const frontDeskA = await verifyTestSession(tokenFor('front-desk-a'));
    const ownerB = await verifyTestSession(tokenFor('owner-b'));

    expect(ownerA).toMatchObject({ tenantId: TEST_SHOPS.a.tenantId, tenantRole: 'TenantAdmin' });
    expect(frontDeskA).toMatchObject({ tenantId: TEST_SHOPS.a.tenantId, tenantRole: 'Member' });
    expect(ownerB).toMatchObject({ tenantId: TEST_SHOPS.b.tenantId, tenantRole: 'TenantAdmin' });
    await expect(getTestIdentity(tokenFor('owner-b'))).resolves.toMatchObject({
      tenantName: TEST_SHOPS.b.name,
    });
  });

  it.each([
    ['an unknown person', tokenFor('someone')],
    ['an inherited key', tokenFor('constructor')],
    ['another signature', tokenFor('owner-a', 'signed')],
    ['a payload that is not JSON', 'a.b.test-session'],
    ['no payload', 'test-session'],
  ])('rejects %s', async (_case, token) => {
    await expect(verifyTestSession(token)).resolves.toBeNull();
    await expect(getTestIdentity(token)).resolves.toBeNull();
  });
});
