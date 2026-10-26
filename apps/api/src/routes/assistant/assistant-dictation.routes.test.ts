import { beforeEach, describe, expect, it } from 'vitest';

import {
  DIAGNOSIS_BASE_PROMPT,
  DIAGNOSIS_JSON_SCHEMA,
} from '../../domain/dictation-profiles/index.js';
import type { DiagnosisDraft } from '../../domain/dictation-profiles/index.js';
import { AiKeyRejectedError } from '../../errors.js';
import { createTestApp, type ApiCaller } from '../../test-support/create-test-app.js';

const idOf = (body: { data?: unknown }) => (body.data as { id: string }).id;

const answer = (changes: Partial<DiagnosisDraft> = {}): DiagnosisDraft => ({
  diagnosis: 'Pastillas delanteras gastadas al límite. Discos con rebaba.',
  findings: [{ description: 'Pastillas delanteras al límite', severity: 'urgent' }],
  suggestedItems: [],
  ...changes,
});

describe('POST /api/assistant/dictation/diagnosis', () => {
  let testApp: Awaited<ReturnType<typeof createTestApp>>;
  let owner: ApiCaller;
  let desk: ApiCaller;
  let orderId: string;
  let serviceId: string;
  let partId: string;

  const diagnose = (text: string, id = orderId, caller = desk) =>
    caller('POST', '/api/assistant/dictation/diagnosis', { text, orderId: id });

  beforeEach(async () => {
    testApp = await createTestApp();
    owner = await testApp.signInAs('owner@shop-1.test');
    desk = await testApp.signInAs('desk@shop-1.test');
    const customer = await owner('POST', '/api/customers', { name: 'Ana Pérez' });
    const vehicle = await testApp.registerVehicleAs('owner@shop-1.test', {
      customerId: idOf(customer.body),
      make: 'Toyota',
      model: 'Hilux',
      plate: 'AB123CD',
    });
    const service = await owner('POST', '/api/service-types', {
      name: 'Cambio de pastillas',
      defaultLaborPrice: 80000,
    });
    const part = await owner('POST', '/api/parts', {
      name: 'Pastillas delanteras',
      brand: 'Bosch',
      unitPrice: 150000,
    });
    serviceId = idOf(service.body);
    partId = idOf(part.body);
    const order = await desk('POST', '/api/service-orders', {
      vehicleId: idOf(vehicle.body),
      odometerIn: 84300,
      complaint: 'Ruido al frenar',
    });
    orderId = idOf(order.body);
    await desk('PUT', `/api/service-orders/${orderId}`, { diagnosis: 'Ruido confirmado' });
    await desk('PUT', `/api/service-orders/${orderId}/intake`, { warningLights: ['brakes'] });
    await owner('PUT', '/api/assistant/settings', {
      apiKey: 'sk-ant-api03-secretAbCd',
      instructions: 'Los frenos se revisan siempre de a pares.',
    });
  });

  it('turns the dictation into a diagnosis with findings and items from the shop catalog', async () => {
    testApp.dictationModel.answer = answer({
      suggestedItems: [
        { kind: 'labor', id: serviceId, quantity: 1, reason: 'Cambiar las pastillas' },
        { kind: 'part', id: partId, quantity: 1, reason: 'Pastillas gastadas' },
        { kind: 'part', id: 'part-of-another-shop', quantity: 1, reason: 'Inventada' },
      ],
    });

    const { status, body } = await diagnose(
      'Las pastillas delanteras están al ras y los discos con rebaba'
    );

    expect(status).toBe(200);
    expect(body.data).toEqual({
      diagnosis: 'Pastillas delanteras gastadas al límite. Discos con rebaba.',
      findings: [{ description: 'Pastillas delanteras al límite', severity: 'urgent' }],
      suggestedItems: [
        {
          kind: 'labor',
          serviceTypeId: serviceId,
          partId: null,
          description: 'Cambio de pastillas',
          quantity: 1,
          unitPrice: 80000,
          reason: 'Cambiar las pastillas',
        },
        {
          kind: 'part',
          serviceTypeId: null,
          partId,
          description: 'Pastillas delanteras',
          quantity: 1,
          unitPrice: 150000,
          reason: 'Pastillas gastadas',
        },
      ],
    });
  });

  it('asks Claude with the diagnosis instructions, the order in the message and search_parts', async () => {
    testApp.dictationModel.answer = answer();

    await diagnose('Pastillas al ras');

    const [request] = testApp.dictationModel.requests;
    expect(request?.apiKey).toBe('sk-ant-api03-secretAbCd');
    expect(request?.system.base).toBe(DIAGNOSIS_BASE_PROMPT);
    expect(request?.system.shop).toContain(`${serviceId} | Cambio de pastillas`);
    expect(request?.system.shop).toContain('Los frenos se revisan siempre de a pares.');
    expect(request?.system.examples).toBeNull();
    expect(request?.outputSchema).toBe(DIAGNOSIS_JSON_SCHEMA);
    expect(request?.tools.map((tool) => tool.name)).toEqual(['search_parts']);
    const message = request?.message.text ?? '';
    expect(message).toContain('"odometer": 84300');
    expect(message).toContain('"brakes"');
    expect(message).toContain('"complaint": "Ruido al frenar"');
    expect(message).toContain('"currentDiagnosis": "Ruido confirmado"');
    expect(message).toContain('Toyota Hilux');
    expect(message).toContain('<dictation>\nPastillas al ras\n</dictation>');
    expect(request?.message.images).toEqual([]);
    // The system blocks are the same for every order of the shop, so they stay cached.
    expect(request?.system.base).not.toContain('Ruido confirmado');
    expect(request?.system.shop).not.toContain('Ruido confirmado');
  });

  it('lets the model look parts up in the shop catalog, and nowhere else', async () => {
    testApp.dictationModel.answer = answer();
    testApp.dictationModel.toolCalls = [{ name: 'search_parts', input: { query: 'pastillas' } }];

    await diagnose('Pastillas al ras');

    expect(testApp.dictationModel.toolResults[0]).toContain(
      `${partId} | Pastillas delanteras | Bosch`
    );
  });

  it('proposes and does not write: the order keeps its diagnosis until the person saves it', async () => {
    testApp.dictationModel.answer = answer();

    await diagnose('Pastillas al ras');
    const order = await desk('GET', `/api/service-orders/${orderId}`);

    expect(order.body.data).toMatchObject({ diagnosis: 'Ruido confirmado' });
  });

  it('records the tokens of the run for the shop and counts them in the owner usage', async () => {
    testApp.dictationModel.answer = answer();

    await diagnose('Pastillas al ras');
    const usage = await owner('GET', '/api/assistant/usage');

    expect(testApp.dictationRunRepository.runs).toEqual([
      expect.objectContaining({
        shopId: 'shop-1',
        profile: 'diagnosis',
        createdById: 'user-2',
        model: 'fake-model',
        inputTokens: 100,
        outputTokens: 50,
        cacheReadTokens: 0,
      }),
    ]);
    expect(usage.body.data).toMatchObject({
      drafts: 0,
      tokens: { input: 100, output: 50, cacheRead: 0 },
    });
  });

  it("answers 404 for another shop's order, without asking Claude or recording anything", async () => {
    const other = await testApp.signInAs('owner@shop-2.test');
    const customer = await other('POST', '/api/customers', { name: 'Luis Gómez' });
    const vehicle = await testApp.registerVehicleAs('owner@shop-2.test', {
      customerId: idOf(customer.body),
      make: 'Ford',
      model: 'Ranger',
      plate: 'ZZ999ZZ',
    });
    const foreign = await other('POST', '/api/service-orders', { vehicleId: idOf(vehicle.body) });

    const { status, body } = await diagnose('Pastillas al ras', idOf(foreign.body));

    expect(status).toBe(404);
    expect(body.error?.code).toBe('NOT_FOUND');
    expect(testApp.dictationModel.requests).toHaveLength(0);
    expect(testApp.dictationRunRepository.runs).toHaveLength(0);
  });

  it('asks for the shop key before reading anything', async () => {
    await owner('PUT', '/api/assistant/settings', { apiKey: null });

    const { status, body } = await diagnose('Pastillas al ras');

    expect(status).toBe(409);
    expect(body.error?.code).toBe('AI_NOT_CONFIGURED');
    expect(testApp.dictationModel.requests).toHaveLength(0);
  });

  it('answers 502 AI_DICTATION_FAILED when Claude cannot answer, and records no run', async () => {
    testApp.dictationModel.unusableAnswer = 'Claude declined the request';

    const { status, body } = await diagnose('Pastillas al ras');

    expect(status).toBe(502);
    expect(body.error?.code).toBe('AI_DICTATION_FAILED');
    expect(testApp.dictationRunRepository.runs).toHaveLength(0);
  });

  it('keeps an answer that goes over a cap, trimmed to it, and records the run', async () => {
    testApp.dictationModel.answer = answer({
      diagnosis: 'd'.repeat(4500),
      findings: Array.from({ length: 25 }, (_, index) => ({
        description: `Hallazgo ${String(index)} ${'x'.repeat(400)}`,
        severity: 'monitor' as const,
      })),
    });

    const { status, body } = await diagnose('Pastillas al ras');

    const data = body.data as { diagnosis: string; findings: { description: string }[] };
    expect(status).toBe(200);
    expect(data.diagnosis).toHaveLength(4000);
    expect(data.findings).toHaveLength(20);
    expect(data.findings[0]?.description).toHaveLength(300);
    expect(testApp.dictationRunRepository.runs).toHaveLength(1);
  });

  it('answers 502 AI_DICTATION_FAILED when the answer is outside the schema, and records its tokens', async () => {
    testApp.dictationModel.answer = { diagnosis: 42 };

    const { status, body } = await diagnose('Pastillas al ras');
    const usage = await owner('GET', '/api/assistant/usage');

    expect(status).toBe(502);
    expect(body.error?.code).toBe('AI_DICTATION_FAILED');
    expect(testApp.dictationRunRepository.runs).toEqual([
      expect.objectContaining({
        shopId: 'shop-1',
        profile: 'diagnosis',
        createdById: 'user-2',
        model: 'fake-model',
        inputTokens: 100,
        outputTokens: 50,
        cacheReadTokens: 0,
      }),
    ]);
    expect(usage.body.data).toMatchObject({ tokens: { input: 100, output: 50, cacheRead: 0 } });
  });

  it('still answers 502 AI_DICTATION_FAILED when recording that failed run fails too', async () => {
    testApp.dictationModel.answer = { diagnosis: 42 };
    testApp.dictationRunRepository.failure = new Error('database is down');

    const { status, body } = await diagnose('Pastillas al ras');

    expect(status).toBe(502);
    expect(body.error?.code).toBe('AI_DICTATION_FAILED');
  });

  it('surfaces the error when recording a successful run fails', async () => {
    testApp.dictationModel.answer = answer();
    testApp.dictationRunRepository.failure = new Error('database is down');

    const { status } = await diagnose('Pastillas al ras');

    expect(status).toBe(500);
  });

  it('caps the suggested items after dropping the ids that are not the shops', async () => {
    const extra = await Promise.all(
      Array.from({ length: 19 }, (_, index) =>
        owner('POST', '/api/service-types', {
          name: `Servicio ${String(index)}`,
          defaultLaborPrice: 1000,
        })
      )
    );
    const validIds = [serviceId, ...extra.map((response) => idOf(response.body))];
    testApp.dictationModel.answer = answer({
      suggestedItems: [
        ...Array.from({ length: 5 }, (_, index) => ({
          kind: 'labor' as const,
          id: `ghost-${String(index)}`,
          quantity: 1,
          reason: 'x',
        })),
        ...validIds.map((id) => ({ kind: 'labor' as const, id, quantity: 1, reason: id })),
      ],
    });

    const { status, body } = await diagnose('Pastillas al ras');

    const data = body.data as { suggestedItems: { serviceTypeId: string }[] };
    expect(status).toBe(200);
    expect(data.suggestedItems.map((item) => item.serviceTypeId)).toEqual(validIds);
  });

  it('lets what Claude says about the key through, as the reception does', async () => {
    testApp.dictationModel.failure = new AiKeyRejectedError();

    const { status, body } = await diagnose('Pastillas al ras');

    expect(status).toBe(422);
    expect(body.error?.code).toBe('AI_KEY_REJECTED');
  });

  it('refuses a dictation with no text or no order, before any lookup', async () => {
    const blank = await diagnose('   ');
    const noOrder = await desk('POST', '/api/assistant/dictation/diagnosis', { text: 'Algo' });
    const tooLong = await diagnose('x'.repeat(4001));

    expect([blank.status, noOrder.status, tooLong.status]).toEqual([400, 400, 400]);
    expect(testApp.dictationModel.requests).toHaveLength(0);
  });

  it('does not serve the reception here: it keeps /intake-drafts', async () => {
    const { status, body } = await desk('POST', '/api/assistant/dictation/intake', {
      text: 'Service',
      orderId,
    });

    expect(status).toBe(400);
    expect(body.error?.code).toBe('VALIDATION_ERROR');
    expect(testApp.dictationModel.requests).toHaveLength(0);
    expect(testApp.intakeModel.requests).toHaveLength(0);
  });

  it('serves every role that can edit an order, and nobody who is not signed in', async () => {
    testApp.dictationModel.answer = answer();

    const asOwner = await diagnose('Pastillas al ras', orderId, owner);
    const anonymous = await testApp.app.request('/api/assistant/dictation/diagnosis', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Algo', orderId }),
    });

    expect(asOwner.status).toBe(200);
    expect(anonymous.status).toBe(401);
  });
});
