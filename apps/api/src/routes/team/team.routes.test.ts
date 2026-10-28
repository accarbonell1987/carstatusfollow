import { beforeEach, describe, expect, it } from 'vitest';

import { createTestApp } from '../../test-support/create-test-app.js';

const carStatusRole = (key: string) => ({
  id: `role-${key}`,
  productId: 'carstatus',
  key,
  name: key,
});
const otherProductRole = { id: 'role-ig', productId: 'instagram', key: 'editor', name: 'Editor' };

describe('team routes', () => {
  let testApp: Awaited<ReturnType<typeof createTestApp>>;
  let adminToken: string;

  const call = async (token: string, method: string, path: string, body?: unknown) => {
    const result = await testApp.app.request(path, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    return {
      status: result.status,
      body: (await result.json()) as { data?: unknown; error?: { code: string } },
    };
  };

  beforeEach(async () => {
    testApp = await createTestApp();
    const directory = testApp.teamDirectory;
    directory.roles.push(carStatusRole('owner'), carStatusRole('front_desk'), otherProductRole);
    directory.members.push(
      {
        id: 'm-admin',
        email: 'owner@shop-1.test',
        fullName: 'Dueña',
        tenantRole: 'TenantAdmin',
        status: 'active',
        productRoles: [],
      },
      {
        id: 'm-desk',
        email: 'desk@shop-1.test',
        fullName: null,
        tenantRole: 'User',
        status: 'pending_first_login',
        productRoles: [carStatusRole('front_desk'), otherProductRole],
      }
    );
    adminToken = await testApp.accessTokenFor('owner@shop-1.test');
    directory.adminTokens.add(adminToken);
  });

  it("lists the organization's people with their CarStatus role", async () => {
    const { status, body } = await call(adminToken, 'GET', '/api/team');

    expect(status).toBe(200);
    expect(body.data).toEqual([
      {
        id: 'm-admin',
        email: 'owner@shop-1.test',
        name: 'Dueña',
        isAdmin: true,
        status: 'active',
        role: null,
      },
      {
        id: 'm-desk',
        email: 'desk@shop-1.test',
        name: null,
        isAdmin: false,
        status: 'pending',
        role: 'front_desk',
      },
    ]);
  });

  it('frees the plan seat of someone who left the organization or was suspended', async () => {
    testApp.teamDirectory.members.push(
      {
        id: 'iam-user-1',
        email: 'owner@shop-1.test',
        fullName: null,
        tenantRole: 'TenantAdmin',
        status: 'active',
        productRoles: [],
      },
      {
        id: 'iam-user-2',
        email: 'desk@shop-1.test',
        fullName: null,
        tenantRole: 'User',
        status: 'suspended',
        productRoles: [],
      }
    );

    await call(adminToken, 'GET', '/api/team');

    expect(testApp.authRepository.memberships.map((membership) => membership.userId)).toEqual([
      'user-1',
      'user-3',
    ]);
  });

  it("changes only the CarStatus role and keeps the member's other products", async () => {
    const { status, body } = await call(adminToken, 'PUT', '/api/team/m-desk/role', {
      role: 'owner',
    });

    expect(status).toBe(200);
    expect((body.data as { role: string }).role).toBe('owner');
    expect(testApp.teamDirectory.members[1]?.productRoles.map((role) => role.id)).toEqual([
      'role-owner',
      'role-ig',
    ]);
  });

  it('takes the CarStatus role away with null', async () => {
    await call(adminToken, 'PUT', '/api/team/m-desk/role', { role: null });

    expect(testApp.teamDirectory.members[1]?.productRoles.map((role) => role.id)).toEqual([
      'role-ig',
    ]);
  });

  it("leaves an organization admin's role alone", async () => {
    const { status, body } = await call(adminToken, 'PUT', '/api/team/m-admin/role', {
      role: 'front_desk',
    });

    expect(status).toBe(409);
    expect(body.error?.code).toBe('TEAM_ADMIN_ROLE_FIXED');
  });

  it('answers 404 for someone outside the organization and refuses unknown roles', async () => {
    expect((await call(adminToken, 'PUT', '/api/team/nobody/role', { role: 'owner' })).status).toBe(
      404
    );
    expect(
      (await call(adminToken, 'PUT', '/api/team/m-desk/role', { role: 'mechanic' })).status
    ).toBe(400);
  });

  it('is for owners, and the IAM still decides who its admin is', async () => {
    const desk = await testApp.signInAs('desk@shop-1.test');
    const otherOwner = await testApp.signInAs('owner@shop-2.test');

    expect((await desk('GET', '/api/team')).status).toBe(403);
    const refused = await otherOwner('GET', '/api/team');
    expect(refused.status).toBe(403);
    expect(refused.body.error?.code).toBe('TEAM_ADMIN_ONLY');
  });
});
