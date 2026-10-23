import { beforeEach, describe, expect, it } from 'vitest';

import { createTestApp, type ApiCaller } from '../../test-support/create-test-app.js';

interface CustomerBody {
  name: string;
  activity: { lastVisitAt: string | null; ordersInShop: number; hasUsedPortal: boolean };
}

describe('customer activity and its filters', () => {
  let testApp: Awaited<ReturnType<typeof createTestApp>>;
  let owner: ApiCaller;
  const ids: Record<string, string> = {};

  const list = async (query = '') => {
    const { body } = await owner('GET', `/api/customers/filter?page=1&pageSize=20${query}`);
    return (body.data as { data: CustomerBody[] }).data;
  };
  const names = async (query: string) =>
    (await list(query)).map((customer) => customer.name).sort();

  beforeEach(async () => {
    testApp = await createTestApp();
    owner = await testApp.signInAs('owner@shop-1.test');
    const customers = [
      { name: 'Ana', email: 'ana@correo.test', phone: '0981111111' },
      { name: 'Flota SA', kind: 'company', email: 'flota@correo.test', notifyOptIn: false },
      { name: 'Beto', phone: '0982222222' },
      { name: 'Sin datos' },
    ];
    for (const customer of customers) {
      const created = await owner('POST', '/api/customers', customer);
      ids[customer.name] = (created.body.data as { id: string }).id;
    }
    const vehicle = await testApp.registerVehicleAs('owner@shop-1.test', {
      customerId: ids['Ana'],
      make: 'Toyota',
      model: 'Corolla',
      plate: 'ANA111',
    });
    await owner('POST', '/api/service-orders', {
      vehicleId: (vehicle.body.data as { id: string }).id,
    });
    await testApp.portalRepository.createSession('shop-1', {
      customerId: ids['Flota SA'] ?? '',
      tokenHash: 'hash',
      expiresAt: new Date(Date.now() + 60_000),
    });
  });

  it('shows the last visit, the orders at the shop and portal use', async () => {
    const byName = Object.fromEntries((await list()).map((customer) => [customer.name, customer]));

    expect(byName['Ana']?.activity).toMatchObject({ ordersInShop: 1, hasUsedPortal: false });
    expect(byName['Ana']?.activity.lastVisitAt).not.toBeNull();
    expect(byName['Flota SA']?.activity).toEqual({
      lastVisitAt: null,
      ordersInShop: 0,
      hasUsedPortal: true,
    });
  });

  it('narrows by kind, shop, notices, portal and reach', async () => {
    expect(await names('&kind=company')).toEqual(['Flota SA']);
    expect(await names('&inShop=true')).toEqual(['Ana']);
    expect(await names('&noEmailNotices=true')).toEqual(['Beto', 'Flota SA', 'Sin datos']);
    expect(await names('&noPortal=true')).toEqual(['Ana', 'Beto', 'Sin datos']);
    expect(await names('&unreachable=true')).toEqual(['Sin datos']);
    expect(await names('&inShop=false')).toHaveLength(4);
  });
});
