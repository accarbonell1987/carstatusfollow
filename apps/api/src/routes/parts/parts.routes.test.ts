import { beforeEach, describe, expect, it } from 'vitest';

import { createTestApp, type ApiCaller } from '../../test-support/create-test-app.js';

interface PartBody {
  id: string;
  sku: string | null;
  name: string;
  brand: string | null;
  unitPrice: number;
}

describe('part routes', () => {
  let testApp: Awaited<ReturnType<typeof createTestApp>>;
  let owner: ApiCaller;

  beforeEach(async () => {
    testApp = await createTestApp();
    owner = await testApp.signInAs('owner@shop-1.test');
  });

  it('creates a part with its code in uppercase', async () => {
    const { status, body } = await owner('POST', '/api/parts', {
      sku: ' fo-123 ',
      name: 'Filtro de aceite',
      brand: 'Mann',
      unitPrice: 8500,
    });

    expect(status).toBe(201);
    expect(body.data).toMatchObject({ sku: 'FO-123', name: 'Filtro de aceite', unitPrice: 8500 });
  });

  it('refuses a code another part already has, but allows many parts without code', async () => {
    await owner('POST', '/api/parts', { sku: 'FO-123', name: 'Filtro' });
    await owner('POST', '/api/parts', { name: 'Tornillo' });

    const duplicate = await owner('POST', '/api/parts', { sku: 'fo-123', name: 'Otro filtro' });
    const noCode = await owner('POST', '/api/parts', { name: 'Arandela' });

    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error?.code).toBe('PART_SKU_TAKEN');
    expect(noCode.status).toBe(201);
  });

  it('searches by code or brand and updates only the fields sent', async () => {
    const created = await owner('POST', '/api/parts', {
      sku: 'PF-9',
      name: 'Pastillas de freno',
      brand: 'Ferodo',
      unitPrice: 20000,
    });
    await owner('POST', '/api/parts', { name: 'Bujía', brand: 'NGK' });
    const { id } = created.body.data as PartBody;

    const byBrand = await owner('GET', '/api/parts/filter?search=ferodo');
    const updated = await owner('PUT', `/api/parts/${id}`, { unitPrice: 22000 });

    expect((byBrand.body.data as { data: PartBody[] }).data.map((part) => part.name)).toEqual([
      'Pastillas de freno',
    ]);
    expect(updated.body.data).toMatchObject({ sku: 'PF-9', brand: 'Ferodo', unitPrice: 22000 });
  });

  it('keeps shops apart and lets the owner and the front desk add parts', async () => {
    const created = await owner('POST', '/api/parts', { name: 'Filtro' });
    const { id } = created.body.data as PartBody;
    const otherShop = await testApp.signInAs('owner@shop-2.test');
    const mechanic = await testApp.signInAs('mechanic@shop-1.test');

    expect((await otherShop('GET', `/api/parts/${id}`)).status).toBe(404);
    expect((await otherShop('DELETE', `/api/parts/${id}`)).status).toBe(404);
    const desk = await testApp.signInAs('desk@shop-1.test');
    expect((await mechanic('POST', '/api/parts', { name: 'Bujía' })).status).toBe(403);
    expect((await desk('POST', '/api/parts', { name: 'Bujía' })).status).toBe(201);
    expect((await desk('PUT', `/api/parts/${id}`, { unitPrice: 1 })).status).toBe(403);
    expect((await desk('DELETE', `/api/parts/${id}`)).status).toBe(403);
    expect((await mechanic('GET', '/api/parts')).status).toBe(200);
  });
});
