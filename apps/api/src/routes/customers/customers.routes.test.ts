import { beforeEach, describe, expect, it } from 'vitest';

import { createTestApp, type ApiCaller } from '../../test-support/create-test-app.js';

interface CustomerBody {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  vehicleCount: number;
}

describe('customer routes', () => {
  let testApp: Awaited<ReturnType<typeof createTestApp>>;
  let owner: ApiCaller;

  beforeEach(async () => {
    testApp = await createTestApp();
    owner = await testApp.signInAs('owner@shop-1.test');
  });

  it('requires a session', async () => {
    const response = await testApp.app.request('/api/customers');

    expect(response.status).toBe(401);
  });

  it('creates a customer, trimming text and turning blanks into null', async () => {
    const { status, body } = await owner('POST', '/api/customers', {
      name: '  María González ',
      email: 'MARIA@example.com',
      phone: '',
    });

    expect(status).toBe(201);
    expect(body.data).toMatchObject({
      name: 'María González',
      email: 'maria@example.com',
      phone: null,
      notifyOptIn: true,
      marketingOptIn: false,
      vehicleCount: 0,
    });
  });

  it('rejects a customer without a name', async () => {
    const { status, body } = await owner('POST', '/api/customers', { name: ' ' });

    expect(status).toBe(400);
    expect(body.error?.code).toBe('VALIDATION_ERROR');
  });

  it('pages and searches by name, phone or email through /filter', async () => {
    for (const name of ['Ana', 'Bruno', 'Carla']) {
      await owner('POST', '/api/customers', { name, phone: name === 'Bruno' ? '11-5555' : null });
    }

    const firstPage = await owner('GET', '/api/customers/filter?page=1&pageSize=2');
    const byPhone = await owner('GET', '/api/customers/filter?search=5555');

    expect(firstPage.body.data).toMatchObject({ total: 3, page: 1, pageSize: 2 });
    expect(
      (firstPage.body.data as { data: CustomerBody[] }).data.map((customer) => customer.name)
    ).toEqual(['Ana', 'Bruno']);
    expect(
      (byPhone.body.data as { data: CustomerBody[] }).data.map((customer) => customer.name)
    ).toEqual(['Bruno']);
  });

  it('updates only the fields sent', async () => {
    const created = await owner('POST', '/api/customers', { name: 'Ana', phone: '123' });
    const { id } = created.body.data as CustomerBody;

    const { body } = await owner('PUT', `/api/customers/${id}`, { email: 'ana@example.com' });

    expect(body.data).toMatchObject({ name: 'Ana', phone: '123', email: 'ana@example.com' });
  });

  it('never shows another shop its customers', async () => {
    const created = await owner('POST', '/api/customers', { name: 'Ana' });
    const { id } = created.body.data as CustomerBody;
    const otherShop = await testApp.signInAs('owner@shop-2.test');

    const list = await otherShop('GET', '/api/customers');
    const single = await otherShop('GET', `/api/customers/${id}`);
    const update = await otherShop('PUT', `/api/customers/${id}`, { name: 'Hijacked' });

    expect((list.body.data as { total: number }).total).toBe(0);
    expect(single.status).toBe(404);
    expect(update.status).toBe(404);
  });

  it('lets the front desk write but not delete, and the mechanic only read', async () => {
    const desk = await testApp.signInAs('desk@shop-1.test');
    const mechanic = await testApp.signInAs('mechanic@shop-1.test');

    const created = await desk('POST', '/api/customers', { name: 'Ana' });
    const { id } = created.body.data as CustomerBody;

    expect(created.status).toBe(201);
    expect((await desk('DELETE', `/api/customers/${id}`)).status).toBe(403);
    expect((await mechanic('POST', '/api/customers', { name: 'Bruno' })).status).toBe(403);
    expect((await mechanic('GET', `/api/customers/${id}`)).status).toBe(200);
  });

  it('refuses to delete a customer who still has vehicles', async () => {
    const created = await owner('POST', '/api/customers', { name: 'Ana' });
    const { id } = created.body.data as CustomerBody;
    await testApp.registerVehicleAs('owner@shop-1.test', {
      customerId: id,
      make: 'Fiat',
      model: 'Uno',
    });
    const stored = testApp.customerRepository.customers.find((customer) => customer.id === id);
    if (stored) {
      stored.vehicleCount = 1;
    }

    const blocked = await owner('DELETE', `/api/customers/${id}`);

    expect(blocked.status).toBe(409);
    expect(blocked.body.error?.code).toBe('CUSTOMER_HAS_VEHICLES');
  });

  it('deletes a customer without vehicles', async () => {
    const created = await owner('POST', '/api/customers', { name: 'Ana' });
    const { id } = created.body.data as CustomerBody;

    const deleted = await owner('DELETE', `/api/customers/${id}`);

    expect(deleted.status).toBe(200);
    expect((await owner('GET', `/api/customers/${id}`)).status).toBe(404);
  });
});
