import { beforeEach, describe, expect, it } from 'vitest';

import { createTestApp, type ApiCaller } from '../../test-support/create-test-app.js';

const PASSWORD = 'secret-password';

describe('account routes', () => {
  let testApp: Awaited<ReturnType<typeof createTestApp>>;
  let mechanic: ApiCaller;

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
    mechanic = await testApp.signInAs('mechanic@shop-1.test');
  });

  it('requires a session', async () => {
    const response = await testApp.app.request('/api/account', { method: 'PUT' });

    expect(response.status).toBe(401);
  });

  it('changes your own name and email, whatever your role', async () => {
    const { status, body } = await mechanic('PUT', '/api/account', {
      name: ' Carlos ',
      email: 'Carlos@Example.com',
    });

    expect(status).toBe(200);
    expect(body.data).toMatchObject({ name: 'Carlos', email: 'carlos@example.com' });
    expect(await signIn('carlos@example.com', PASSWORD)).toBe(200);
  });

  it('refuses an email another account uses', async () => {
    const { status, body } = await mechanic('PUT', '/api/account', {
      email: 'owner@shop-2.test',
    });

    expect(status).toBe(409);
    expect(body.error?.code).toBe('EMAIL_TAKEN');
  });

  it('asks for the current password before changing it', async () => {
    const { status, body } = await mechanic('PUT', '/api/account/password', {
      currentPassword: 'wrong-password',
      newPassword: 'otra-clave-larga',
    });

    expect(status).toBe(400);
    expect(body.error?.code).toBe('CURRENT_PASSWORD_INCORRECT');
  });

  it('changes the password and ends every other session, keeping this one', async () => {
    const otherDevice = await testApp.signInAs('mechanic@shop-1.test');

    const { status } = await mechanic('PUT', '/api/account/password', {
      currentPassword: PASSWORD,
      newPassword: 'otra-clave-larga',
    });

    expect(status).toBe(200);
    expect((await mechanic('GET', '/api/customers')).status).toBe(200);
    expect((await otherDevice('GET', '/api/customers')).status).toBe(401);
    expect(await signIn('mechanic@shop-1.test', 'otra-clave-larga')).toBe(200);
  });
});
