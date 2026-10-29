import { afterEach, describe, expect, it } from 'vitest';

import type { AgentDraft } from '../../domain/intake-draft.js';
import { calendarDateIn } from '../../domain/maintenance.js';
import { createTestApp } from '../../test-support/create-test-app.js';

const emptyDraft: AgentDraft = {
  vehicle: { vehicleId: null, plate: null, make: null, model: null, year: null, type: null },
  odometer: null,
  complaint: 'Service',
  notes: null,
  intake: {
    fuelLevel: null,
    priorDamage: null,
    belongings: null,
    warningLights: [],
    observations: null,
  },
  items: [],
  repairTemplateId: null,
  questions: [],
  inferredFields: [],
};

/** The in-memory shop's month, as the calls are stamped with the real clock. */
const thisMonth = () => calendarDateIn(new Date(), 'America/Argentina/Buenos_Aires').slice(0, 7);

const internal = { 'Content-Type': 'application/json', 'x-internal-token': 'secret-1' };

describe('AI credits under a monthly plan cap', () => {
  afterEach(() => {
    delete process.env['INTERNAL_API_TOKEN'];
  });

  const setUp = async () => {
    const testApp = await createTestApp({ planLimits: { aiCredits: 4 } });
    testApp.intakeModel.answer = emptyDraft;
    const owner = await testApp.signInAs('owner@shop-1.test');
    const draft = () => {
      const form = new FormData();
      form.append('text', 'Service de 10.000 km');
      return testApp.uploadAs('owner@shop-1.test', '/api/intake-drafts', form);
    };
    return { testApp, owner, draft };
  };

  it('spends 3 credits per reception and refuses the one that no longer fits', async () => {
    const { testApp, owner, draft } = await setUp();

    expect((await draft()).status).toBe(201);
    const refused = await draft();
    const usage = await owner('GET', '/api/plan/usage');

    expect(refused.status).toBe(403);
    expect(refused.body.error?.code).toBe('PLAN_AI_CREDITS_LIMIT');
    expect(testApp.intakeModel.requests).toHaveLength(1);
    expect(usage.body.data).toMatchObject({
      aiCredits: {
        used: 3,
        limit: 4,
        included: 4,
        packs: 0,
        calls: { reception: 1, diagnosis: 0, chat: 0 },
      },
    });
  });

  it('lets Corehub sell a pack that lifts the cap and read the month back', async () => {
    process.env['INTERNAL_API_TOKEN'] = 'secret-1';
    const { testApp, draft } = await setUp();
    await draft();

    const sold = await testApp.app.request('/api/internal/shops/shop-1/ai-credit-packs', {
      method: 'POST',
      headers: internal,
      body: JSON.stringify({ credits: 100, note: 'Factura 001-123' }),
    });
    const lifted = await draft();
    const report = await testApp.app.request(`/api/internal/ai-usage?month=${thisMonth()}`, {
      headers: internal,
    });

    expect(sold.status).toBe(201);
    expect(lifted.status).toBe(201);
    const { data } = (await report.json()) as {
      data: { shops: { tenantId: string; credits: { used: number; limit: number } }[] };
    };
    expect(data.shops).toHaveLength(1);
    expect(data.shops[0]).toMatchObject({ tenantId: 'shop-1', credits: { used: 6, limit: 104 } });
  });

  it('refuses a pack outside 1 to 10.000 credits and a month that is not YYYY-MM', async () => {
    process.env['INTERNAL_API_TOKEN'] = 'secret-1';
    const { testApp } = await setUp();

    const pack = await testApp.app.request('/api/internal/shops/shop-1/ai-credit-packs', {
      method: 'POST',
      headers: internal,
      body: JSON.stringify({ credits: 0 }),
    });
    const report = await testApp.app.request('/api/internal/ai-usage?month=octubre', {
      headers: internal,
    });

    expect(pack.status).toBe(400);
    expect(report.status).toBe(400);
  });
});
