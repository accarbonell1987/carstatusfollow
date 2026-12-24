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

    expect((await otherShop('GET', `/api/parts/${id}`)).status).toBe(404);
    expect((await otherShop('DELETE', `/api/parts/${id}`)).status).toBe(404);
    const desk = await testApp.signInAs('desk@shop-1.test');
    expect((await desk('POST', '/api/parts', { name: 'Bujía' })).status).toBe(201);
    expect((await desk('PUT', `/api/parts/${id}`, { unitPrice: 1 })).status).toBe(403);
    expect((await desk('DELETE', `/api/parts/${id}`)).status).toBe(403);
    expect((await desk('GET', '/api/parts')).status).toBe(200);
  });

  describe('changing prices by a percentage', () => {
    const PREVIEW = '/api/parts/price-changes/preview';
    const APPLY = '/api/parts/price-changes';

    const pricesOf = async (caller: ApiCaller) => {
      const { body } = await caller('GET', '/api/parts');
      return Object.fromEntries(
        (body.data as { data: PartBody[] }).data.map((part) => [part.name, part.unitPrice])
      );
    };
    const previewAs = async (caller: ApiCaller, request: object) => {
      const { status, body } = await caller('POST', PREVIEW, request);
      return {
        status,
        code: body.error?.code,
        preview: body.data as { changed: number; previewToken: string },
      };
    };

    beforeEach(async () => {
      const shop = (await owner('GET', '/api/shop')).body.data as object;
      const guaranies = await owner('PUT', '/api/shop', { ...shop, currency: 'PYG' });
      expect(guaranies.status).toBe(200);
      await owner('POST', '/api/parts', { name: 'Filtro', brand: 'Mann', unitPrice: 47350 });
      await owner('POST', '/api/parts', { name: 'Bujía', brand: 'NGK', unitPrice: 20000 });
      await owner('POST', '/api/parts', { name: 'Tornillo', brand: 'MANN' });
    });

    it('previews without writing and then changes every part, leaving 0 at 0', async () => {
      const request = { percent: 7, brand: null };
      const { status, preview } = await previewAs(owner, request);

      expect(status).toBe(200);
      expect(preview).toMatchObject({
        total: 3,
        changed: 2,
        unpriced: 1,
        examples: [
          { name: 'Bujía', before: 20000, after: 21400 },
          { name: 'Filtro', before: 47350, after: 50700 },
        ],
      });
      expect(await pricesOf(owner)).toEqual({ Filtro: 47350, Bujía: 20000, Tornillo: 0 });

      const applied = await owner('POST', APPLY, {
        ...request,
        previewToken: preview.previewToken,
      });

      expect(applied.body.data).toEqual({ changed: 2, isRepeat: false });
      expect(await pricesOf(owner)).toEqual({ Filtro: 50700, Bujía: 21400, Tornillo: 0 });
    });

    it('changes only the brand asked for', async () => {
      const brands = await owner('GET', '/api/parts/brands');
      const request = { percent: -10, brand: 'mann' };
      const { preview } = await previewAs(owner, request);
      await owner('POST', APPLY, { ...request, previewToken: preview.previewToken });

      expect(brands.body.data).toEqual(['Mann', 'NGK']);
      expect(await pricesOf(owner)).toEqual({ Filtro: 42600, Bujía: 20000, Tornillo: 0 });
    });

    it('answers a repeated request with what was saved, without applying it twice', async () => {
      const request = { percent: 10, brand: null };
      const { preview } = await previewAs(owner, request);
      const body = { ...request, previewToken: preview.previewToken };
      const status = `${APPLY}/${preview.previewToken}`;
      expect((await owner('GET', status)).body.data).toEqual({ changed: null });

      // The answer to the first one is lost; a double click sends two at once.
      const results = await Promise.all([owner('POST', APPLY, body), owner('POST', APPLY, body)]);
      const later = await owner('POST', APPLY, body);

      expect(results.map(({ body: { data } }) => data)).toEqual([
        { changed: 2, isRepeat: false },
        { changed: 2, isRepeat: true },
      ]);
      expect(later.body.data).toEqual({ changed: 2, isRepeat: true });
      expect((await owner('GET', status)).body.data).toEqual({ changed: 2 });
      expect(await pricesOf(owner)).toMatchObject({ Filtro: 52100, Bujía: 22000 });
    });

    it('applies a new change with the same percentage, even from the same prices', async () => {
      const request = { percent: 10, brand: 'NGK' };
      const parts = (await owner('GET', '/api/parts?search=buj')).body.data as { data: PartBody[] };
      const applyNew = async () => {
        const { preview } = await previewAs(owner, request);
        const applied = await owner('POST', APPLY, {
          ...request,
          previewToken: preview.previewToken,
        });
        expect(applied.body.data).toEqual({ changed: 1, isRepeat: false });
      };

      await applyNew();
      await applyNew();
      expect(await pricesOf(owner)).toMatchObject({ Bujía: 24200 });

      await owner('PUT', `/api/parts/${parts.data[0]?.id ?? ''}`, { unitPrice: 20000 });
      await applyNew();
      expect(await pricesOf(owner)).toMatchObject({ Bujía: 22000 });
    });

    it('does not apply over prices that moved after the preview', async () => {
      const request = { percent: 10, brand: null };
      const second = await previewAs(owner, request);
      await owner('POST', '/api/parts', { name: 'Correa', unitPrice: 1000 });
      const outdated = await owner('POST', APPLY, {
        ...request,
        previewToken: second.preview.previewToken,
      });

      expect(outdated.status).toBe(409);
      expect(outdated.body.error?.code).toBe('PRICE_PREVIEW_OUTDATED');
      expect(await pricesOf(owner)).toMatchObject({ Filtro: 47350, Correa: 1000 });
    });

    it('is only for the owner', async () => {
      const desk = await testApp.signInAs('desk@shop-1.test');
      const request = { percent: 10, brand: null };
      const { preview } = await previewAs(owner, request);

      expect((await previewAs(desk, request)).status).toBe(403);
      const applied = await desk('POST', APPLY, {
        ...request,
        previewToken: preview.previewToken,
      });
      expect(applied.status).toBe(403);
      expect((await desk('GET', `${APPLY}/${preview.previewToken}`)).status).toBe(403);
      expect(await pricesOf(owner)).toMatchObject({ Filtro: 47350, Bujía: 20000 });
    });

    it('never reaches the parts or brands of another shop', async () => {
      const otherShop = await testApp.signInAs('owner@shop-2.test');
      await otherShop('POST', '/api/parts', { name: 'Ajeno', brand: 'Bosch', unitPrice: 5000 });
      const request = { percent: 10, brand: null };
      const { preview } = await previewAs(owner, request);
      await owner('POST', APPLY, { ...request, previewToken: preview.previewToken });

      expect(preview.changed).toBe(2);
      const status = await otherShop('GET', `${APPLY}/${preview.previewToken}`);
      expect(status.body.data).toEqual({ changed: null });
      expect(await pricesOf(otherShop)).toEqual({ Ajeno: 5000 });
      expect((await owner('GET', '/api/parts/brands')).body.data).not.toContain('Bosch');
    });

    it('refuses percentages that make no sense and prices past the limit, writing nothing', async () => {
      for (const percent of [0, -100, -150, 1000.5, 7.123]) {
        const { status, code } = await previewAs(owner, { percent, brand: null });
        expect([status, code], String(percent)).toEqual([400, 'INVALID_PRICE_PERCENT']);
      }
      expect((await previewAs(owner, { percent: '10', brand: null })).status).toBe(400);

      await owner('POST', '/api/parts', { name: 'Motor', unitPrice: 9_000_000_000 });
      const tooHigh = { percent: 50, brand: null };
      expect((await previewAs(owner, tooHigh)).code).toBe('PART_PRICE_TOO_HIGH');
      const applied = await owner('POST', APPLY, { ...tooHigh, previewToken: 'any' });
      expect(applied.body.error?.code).toBe('PART_PRICE_TOO_HIGH');
      expect(await pricesOf(owner)).toMatchObject({ Filtro: 47350, Motor: 9_000_000_000 });
    });

    it('leaves the prices of orders already loaded as they were', async () => {
      const customer = await owner('POST', '/api/customers', { name: 'Ana' });
      const vehicle = await testApp.registerVehicleAs('owner@shop-1.test', {
        customerId: (customer.body.data as { id: string }).id,
        make: 'Fiat',
        model: 'Cronos',
        plate: 'AB123CD',
      });
      const order = await owner('POST', '/api/service-orders', {
        vehicleId: (vehicle.body.data as { id: string }).id,
      });
      const orderPath = `/api/service-orders/${(order.body.data as { id: string }).id}`;
      const parts = (await owner('GET', '/api/parts?search=filtro')).body.data as {
        data: PartBody[];
      };
      await owner('POST', `${orderPath}/items`, { kind: 'part', partId: parts.data[0]?.id });

      const request = { percent: 10, brand: null };
      const { preview } = await previewAs(owner, request);
      await owner('POST', APPLY, { ...request, previewToken: preview.previewToken });

      expect((await owner('GET', orderPath)).body.data).toMatchObject({
        items: [{ description: 'Filtro', unitPrice: 47350 }],
        total: 47350,
      });
    });
  });
});
