import { beforeEach, describe, expect, it } from 'vitest';

import { createTestApp, photoFile } from '../../test-support/create-test-app.js';

describe('feedback routes', () => {
  let testApp: Awaited<ReturnType<typeof createTestApp>>;

  const feedbackForm = (fields: Record<string, string>, file?: File) => {
    const form = new FormData();
    Object.entries(fields).forEach(([name, value]) => {
      form.append(name, value);
    });
    if (file) {
      form.append('file', file);
    }
    return form;
  };

  beforeEach(async () => {
    testApp = await createTestApp({ now: () => new Date('2026-10-21T15:00:00Z') });
    const shop = { id: 'shop-1', name: 'Shop 1', slug: 'shop-1', currency: 'PYG', logoUrl: null };
    testApp.authRepository.profiles.push(
      { user: { id: 'user-1', email: 'owner@shop-1.test', name: 'Dueña' }, shop, role: 'owner' },
      {
        user: { id: 'user-3', email: 'mechanic@shop-1.test', name: 'Mecánico' },
        shop,
        role: 'mechanic',
      }
    );
  });

  it('takes a comment from any role, with who sent it and from which screen, and emails it', async () => {
    const response = await testApp.uploadAs(
      'mechanic@shop-1.test',
      '/api/feedback',
      feedbackForm({
        kind: 'problem',
        message: 'No encuentro el botón de fotos',
        page: '/orders/1',
      })
    );

    expect(response.status).toBe(201);
    const [stored] = testApp.feedbackRepository.feedback;
    expect(stored).toMatchObject({
      shopId: 'shop-1',
      kind: 'problem',
      message: 'No encuentro el botón de fotos',
      page: '/orders/1',
      appVersion: 'test',
      photoKey: null,
      author: { kind: 'staff', email: 'mechanic@shop-1.test', role: 'mechanic' },
    });
    const [email] = testApp.mailer.sent;
    expect(email).toMatchObject({
      to: 'feedback@carstatus.test',
      subject: '[CarStatus] Problema de Shop 1',
      replyTo: 'mechanic@shop-1.test',
    });
    expect(email?.text).toContain('mecánico');
  });

  it('keeps an optional screenshot under the shop folder', async () => {
    const response = await testApp.uploadAs(
      'owner@shop-1.test',
      '/api/feedback',
      feedbackForm({ kind: 'idea', message: 'Sumar un filtro' }, photoFile('image/png'))
    );

    expect(response.status).toBe(201);
    const [stored] = testApp.feedbackRepository.feedback;
    expect(stored?.photoKey).toMatch(/^shops\/shop-1\/feedback\/.+\.png$/);
    expect(testApp.photoStorage.files.has(stored?.photoKey ?? '')).toBe(true);
  });

  it('rejects an empty message and a screenshot that is not an image', async () => {
    const empty = await testApp.uploadAs(
      'owner@shop-1.test',
      '/api/feedback',
      feedbackForm({ kind: 'idea', message: '   ' })
    );
    const pdf = await testApp.uploadAs(
      'owner@shop-1.test',
      '/api/feedback',
      feedbackForm({ kind: 'idea', message: 'Hola' }, photoFile('application/pdf'))
    );

    expect(empty.status).toBe(400);
    expect(pdf.status).toBe(415);
    expect(testApp.feedbackRepository.feedback).toHaveLength(0);
    expect(testApp.photoStorage.files.size).toBe(0);
  });

  it('takes a comment from a customer signed in to the portal', async () => {
    const owner = await testApp.signInAs('owner@shop-1.test');
    const customer = await owner('POST', '/api/customers', {
      name: 'Ana Pérez',
      email: 'ana@example.com',
    });
    const customerId = (customer.body.data as { id: string }).id;
    const link = await owner('POST', `/api/customers/${customerId}/portal-link`);
    const token = (link.body.data as { url: string }).url.split('/portal/link/')[1]?.split('?')[0];
    const session = await testApp.app.request('/api/portal/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    });
    const { accessToken } = ((await session.json()) as { data: { accessToken: string } }).data;

    const anonymous = await testApp.app.request('/api/portal/feedback', {
      method: 'POST',
      body: feedbackForm({ kind: 'praise', message: 'Muy cómodo' }),
    });
    const signedIn = await testApp.app.request('/api/portal/feedback', {
      method: 'POST',
      headers: { 'X-Portal-Token': accessToken, 'User-Agent': 'Phone browser' },
      body: feedbackForm({ kind: 'praise', message: 'Muy cómodo', page: '/portal' }),
    });

    expect(anonymous.status).toBe(401);
    expect(signedIn.status).toBe(201);
    expect(testApp.feedbackRepository.feedback.at(-1)).toMatchObject({
      shopId: 'shop-1',
      userAgent: 'Phone browser',
      author: { kind: 'customer', id: customerId, name: 'Ana Pérez', role: null },
    });
  });
});
