import { beforeEach, describe, expect, it } from 'vitest';

import type { AgentDraft } from '../../domain/intake-draft.js';
import { createTestApp, type ApiCaller } from '../../test-support/create-test-app.js';

const idOf = (body: { data?: unknown }) => (body.data as { id: string }).id;
const MINUTE = 60 * 1000;

const answer = (changes: Partial<AgentDraft> = {}): AgentDraft => ({
  vehicle: { vehicleId: null, plate: null, make: null, model: null, year: null, type: null },
  odometer: null,
  complaint: null,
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
  ...changes,
});

describe('what the assistant learns from its receptions', () => {
  let testApp: Awaited<ReturnType<typeof createTestApp>>;
  let owner: ApiCaller;
  let desk: ApiCaller;
  let vehicleId: string;
  let clock: Date;

  const draft = (text: string) => {
    const form = new FormData();
    form.append('text', text);
    return testApp.uploadAs('desk@shop-1.test', '/api/intake-drafts', form);
  };

  beforeEach(async () => {
    clock = new Date();
    testApp = await createTestApp({ now: () => clock });
    owner = await testApp.signInAs('owner@shop-1.test');
    desk = await testApp.signInAs('desk@shop-1.test');
    const customer = await owner('POST', '/api/customers', { name: 'Ana Pérez' });
    const vehicle = await testApp.registerVehicleAs('owner@shop-1.test', {
      customerId: idOf(customer.body),
      make: 'Toyota',
      model: 'Hilux',
      plate: 'AB123CD',
    });
    vehicleId = idOf(vehicle.body);
    await owner('PUT', '/api/assistant/settings', { apiKey: 'sk-ant-api03-secretAbCd' });
  });

  /** A reception the person corrected: another odometer and one more item. */
  const confirmReception = async () => {
    const service = await owner('POST', '/api/service-types', {
      name: 'Cambio de aceite',
      defaultLaborPrice: 50000,
    });
    testApp.intakeModel.answer = answer({
      vehicle: { vehicleId, plate: 'AB123CD', make: null, model: null, year: null, type: null },
      odometer: 150000,
      complaint: 'Service',
      items: [{ kind: 'labor', catalogId: idOf(service.body), description: 'Aceite', quantity: 1 }],
    });
    const created = await draft('Service de la Hilux, 152 mil');
    const order = await desk('POST', '/api/service-orders', {
      vehicleId,
      odometerIn: 152000,
      complaint: 'Service',
      intakeDraftId: idOf(created.body),
    });
    for (const item of [
      { kind: 'labor', serviceTypeId: idOf(service.body), quantity: 1 },
      { kind: 'part', description: 'Filtro de aire', quantity: 1, unitPrice: 30000 },
    ]) {
      await desk('POST', `/api/service-orders/${idOf(order.body)}/items`, item);
    }
  };

  it('compares the draft with the order once the reception is over', async () => {
    await confirmReception();

    const during = await owner('GET', '/api/assistant/usage');
    clock = new Date(clock.getTime() + 20 * MINUTE);
    const after = await owner('GET', '/api/assistant/usage?days=7');

    expect(during.body.data).toMatchObject({ drafts: 1, opened: 1, reviewed: 0 });
    expect(after.status).toBe(200);
    expect(after.body.data).toMatchObject({
      drafts: 1,
      opened: 1,
      reviewed: 1,
      unchanged: 0,
      corrections: [
        { field: 'odometer', count: 1 },
        { field: 'items', count: 1 },
      ],
      byTask: [{ task: 'reception', runs: 1 }],
      tokens: { input: 100, output: 50, cacheRead: 0 },
    });
  });

  it('teaches the next reception with the confirmed ones', async () => {
    testApp.intakeModel.answer = answer();
    await draft('Sin abrir');
    const first = testApp.intakeModel.requests.at(-1);
    await confirmReception();
    clock = new Date(clock.getTime() + 20 * MINUTE);

    await draft('Frenos');
    const examples = testApp.intakeModel.requests.at(-1)?.system.examples;

    expect(first?.system.examples).toBeNull();
    expect(examples).toContain('Service de la Hilux, 152 mil');
    expect(examples).toContain('They changed: odometer, items');
    expect(examples).toContain('Filtro de aire x1 [not in catalog]');
    expect(examples).not.toContain('Sin abrir');
  });

  it('shows the usage only to the owner', async () => {
    const { status } = await desk('GET', '/api/assistant/usage');

    expect(status).toBe(403);
  });
});
