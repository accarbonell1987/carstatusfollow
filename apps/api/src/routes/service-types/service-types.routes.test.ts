import { beforeEach, describe, expect, it } from 'vitest';

import { createTestApp, type ApiCaller } from '../../test-support/create-test-app.js';

interface ServiceTypeBody {
  id: string;
  name: string;
  description: string | null;
  defaultLaborPrice: number;
}

describe('service type routes', () => {
  let testApp: Awaited<ReturnType<typeof createTestApp>>;
  let owner: ApiCaller;

  beforeEach(async () => {
    testApp = await createTestApp();
    owner = await testApp.signInAs('owner@shop-1.test');
  });

  it('creates a service type, rounding the price to cents', async () => {
    const { status, body } = await owner('POST', '/api/service-types', {
      name: ' Cambio de aceite ',
      description: '',
      defaultLaborPrice: 15000.456,
    });

    expect(status).toBe(201);
    expect(body.data).toMatchObject({
      name: 'Cambio de aceite',
      description: null,
      defaultLaborPrice: 15000.46,
    });
  });

  it('rejects a negative price', async () => {
    const { status } = await owner('POST', '/api/service-types', {
      name: 'Frenos',
      defaultLaborPrice: -1,
    });

    expect(status).toBe(400);
  });

  it('refuses a second service with the same name in any casing', async () => {
    await owner('POST', '/api/service-types', { name: 'Frenos' });

    const { status, body } = await owner('POST', '/api/service-types', { name: 'FRENOS' });

    expect(status).toBe(409);
    expect(body.error?.code).toBe('SERVICE_TYPE_NAME_TAKEN');
  });

  it('lets a service keep its own name when updated', async () => {
    const created = await owner('POST', '/api/service-types', { name: 'Frenos' });
    const { id } = created.body.data as ServiceTypeBody;

    const { status, body } = await owner('PUT', `/api/service-types/${id}`, {
      defaultLaborPrice: 30000,
    });

    expect(status).toBe(200);
    expect(body.data).toMatchObject({ name: 'Frenos', defaultLaborPrice: 30000 });
  });

  it('searches by name through /filter and keeps shops apart', async () => {
    for (const name of ['Alineación', 'Frenos', 'Cambio de aceite']) {
      await owner('POST', '/api/service-types', { name });
    }
    const otherShop = await testApp.signInAs('owner@shop-2.test');

    const search = await owner('GET', '/api/service-types/filter?search=aceite');
    const otherList = await otherShop('GET', '/api/service-types');

    expect(
      (search.body.data as { data: ServiceTypeBody[] }).data.map((serviceType) => serviceType.name)
    ).toEqual(['Cambio de aceite']);
    expect((otherList.body.data as { total: number }).total).toBe(0);
  });

  it('lets the front desk add services but only the owner change them', async () => {
    const created = await owner('POST', '/api/service-types', { name: 'Frenos' });
    const { id } = created.body.data as ServiceTypeBody;
    const desk = await testApp.signInAs('desk@shop-1.test');
    const mechanic = await testApp.signInAs('mechanic@shop-1.test');

    expect((await desk('POST', '/api/service-types', { name: 'Embrague' })).status).toBe(201);
    expect((await mechanic('POST', '/api/service-types', { name: 'Escape' })).status).toBe(403);
    expect((await desk('DELETE', `/api/service-types/${id}`)).status).toBe(403);
    expect((await desk('PUT', `/api/service-types/${id}`, { name: 'X' })).status).toBe(403);
    expect((await mechanic('GET', `/api/service-types/${id}`)).status).toBe(200);
    expect((await owner('DELETE', `/api/service-types/${id}`)).status).toBe(200);
    expect((await owner('GET', `/api/service-types/${id}`)).status).toBe(404);
  });
});
