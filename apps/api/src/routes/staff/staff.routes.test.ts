import { beforeEach, describe, expect, it } from 'vitest';

import { createTestApp, type ApiCaller } from '../../test-support/create-test-app.js';

interface MemberBody {
  id: string;
  name: string;
  email: string;
  role: string;
  hasOtherShops: boolean;
}

const OWNER_ID = 'user-1';
const DESK_ID = 'user-2';
const MECHANIC_ID = 'user-3';

describe('staff routes', () => {
  let testApp: Awaited<ReturnType<typeof createTestApp>>;
  let owner: ApiCaller;

  const signIn = async (email: string, password: string) => {
    const response = await testApp.app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    return response.status;
  };

  beforeEach(async () => {
    testApp = await createTestApp();
    owner = await testApp.signInAs('owner@shop-1.test');
  });

  it("lists only the caller's shop, and only for owners", async () => {
    const desk = await testApp.signInAs('desk@shop-1.test');
    const mechanic = await testApp.signInAs('mechanic@shop-1.test');

    const { status, body } = await owner('GET', '/api/staff');

    expect(status).toBe(200);
    expect((body.data as MemberBody[]).map((member) => member.email).sort()).toEqual([
      'desk@shop-1.test',
      'mechanic@shop-1.test',
      'owner@shop-1.test',
    ]);
    expect((await desk('GET', '/api/staff')).status).toBe(403);
    expect((await mechanic('POST', '/api/staff', {})).status).toBe(403);
    expect((await testApp.app.request('/api/staff')).status).toBe(401);
  });

  it('adds a new member who can then sign in to the shop', async () => {
    const { status, body } = await owner('POST', '/api/staff', {
      name: '  Ana Gómez ',
      email: 'ANA@example.com',
      role: 'mechanic',
      password: 'clave-inicial',
    });

    expect(status).toBe(201);
    expect(body.data).toMatchObject({
      name: 'Ana Gómez',
      email: 'ana@example.com',
      role: 'mechanic',
      hasOtherShops: false,
    });
    expect(await signIn('ana@example.com', 'clave-inicial')).toBe(200);
  });

  it('adds an account of another shop as a membership, keeping its password', async () => {
    const { status, body } = await owner('POST', '/api/staff', {
      name: 'Otro nombre',
      email: 'owner@shop-2.test',
      role: 'front_desk',
      password: 'ignored-password',
    });

    expect(status).toBe(201);
    expect(body.data).toMatchObject({
      name: 'owner@shop-2.test',
      role: 'front_desk',
      hasOtherShops: true,
    });
    expect(await signIn('owner@shop-2.test', 'ignored-password')).toBe(401);
    expect(await signIn('owner@shop-2.test', 'secret-password')).toBe(200);
  });

  it('refuses someone already on the team and a short password', async () => {
    const duplicate = await owner('POST', '/api/staff', {
      name: 'Recepción',
      email: 'desk@shop-1.test',
      role: 'mechanic',
      password: 'clave-inicial',
    });
    const short = await owner('POST', '/api/staff', {
      name: 'Ana',
      email: 'ana@example.com',
      role: 'mechanic',
      password: 'corta',
    });

    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error?.code).toBe('STAFF_MEMBER_EXISTS');
    expect(short.status).toBe(400);
  });

  it('changes roles, and the new role applies to the open session at once', async () => {
    const mechanic = await testApp.signInAs('mechanic@shop-1.test');

    const { status, body } = await owner('PUT', `/api/staff/${MECHANIC_ID}`, { role: 'owner' });

    expect(status).toBe(200);
    expect(body.data).toMatchObject({ role: 'owner' });
    expect((await mechanic('GET', '/api/staff')).status).toBe(200);
  });

  it('does not let an owner demote, remove or reset themselves', async () => {
    const demote = await owner('PUT', `/api/staff/${OWNER_ID}`, { role: 'mechanic' });
    const remove = await owner('DELETE', `/api/staff/${OWNER_ID}`);
    const reset = await owner('PUT', `/api/staff/${OWNER_ID}/password`, {
      password: 'nueva-clave-123',
    });

    expect([demote, remove, reset].map((response) => response.body.error?.code)).toEqual([
      'CANNOT_MANAGE_SELF',
      'CANNOT_MANAGE_SELF',
      'CANNOT_MANAGE_SELF',
    ]);
  });

  it('removes a member and ends their sessions in the shop', async () => {
    const desk = await testApp.signInAs('desk@shop-1.test');

    const { status } = await owner('DELETE', `/api/staff/${DESK_ID}`);

    expect(status).toBe(200);
    expect((await desk('GET', '/api/customers')).status).toBe(401);
    expect(
      testApp.authRepository.sessions
        .filter((session) => session.userId === DESK_ID)
        .every((session) => session.revokedAt !== null)
    ).toBe(true);
    expect(((await owner('GET', '/api/staff')).body.data as MemberBody[]).length).toBe(2);
  });

  it('lets another owner be removed while one remains', async () => {
    await owner('PUT', `/api/staff/${MECHANIC_ID}`, { role: 'owner' });
    const secondOwner = await testApp.signInAs('mechanic@shop-1.test');

    const removed = await secondOwner('DELETE', `/api/staff/${OWNER_ID}`);

    expect(removed.status).toBe(200);
    expect((await owner('GET', '/api/staff')).status).toBe(401);
  });

  it('resets a password and signs the member out everywhere', async () => {
    const desk = await testApp.signInAs('desk@shop-1.test');

    const { status } = await owner('PUT', `/api/staff/${DESK_ID}/password`, {
      password: 'nueva-clave-123',
    });

    expect(status).toBe(200);
    expect((await desk('GET', '/api/customers')).status).toBe(401);
    expect(await signIn('desk@shop-1.test', 'secret-password')).toBe(401);
    expect(await signIn('desk@shop-1.test', 'nueva-clave-123')).toBe(200);
  });

  it('refuses to reset the password of an account another shop shares', async () => {
    const added = await owner('POST', '/api/staff', {
      name: 'Dueño 2',
      email: 'owner@shop-2.test',
      role: 'mechanic',
      password: 'ignored-password',
    });
    const { id } = added.body.data as MemberBody;

    const reset = await owner('PUT', `/api/staff/${id}/password`, { password: 'nueva-clave-123' });

    expect(reset.status).toBe(409);
    expect(reset.body.error?.code).toBe('SHARED_ACCOUNT');
  });

  it('keeps shops apart', async () => {
    const otherShop = await testApp.signInAs('owner@shop-2.test');

    expect((await otherShop('PUT', `/api/staff/${DESK_ID}`, { role: 'owner' })).status).toBe(404);
    expect((await otherShop('DELETE', `/api/staff/${DESK_ID}`)).status).toBe(404);
    expect(
      (await otherShop('PUT', `/api/staff/${DESK_ID}/password`, { password: 'nueva-clave-123' }))
        .status
    ).toBe(404);
  });
});
