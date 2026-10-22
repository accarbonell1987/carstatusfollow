import { beforeEach, describe, expect, it } from 'vitest';

import { createTestApp, type ApiCaller } from '../../test-support/create-test-app.js';

const emptyAnswer = {
  vehicle: { vehicleId: null, plate: null, make: null, model: null, year: null, type: null },
  odometer: null,
  complaint: 'Service de los 50.000',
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
  questions: ['¿Qué vehículo es?'],
  inferredFields: [],
};

describe('assistant routes', () => {
  let testApp: Awaited<ReturnType<typeof createTestApp>>;
  let owner: ApiCaller;
  let desk: ApiCaller;

  beforeEach(async () => {
    testApp = await createTestApp();
    owner = await testApp.signInAs('owner@shop-1.test');
    desk = await testApp.signInAs('desk@shop-1.test');
  });

  it('starts without a key', async () => {
    const { status, body } = await desk('GET', '/api/assistant/settings');

    expect(status).toBe(200);
    expect(body.data).toEqual({
      isConfigured: false,
      keyHint: null,
      instructions: null,
      vocabulary: null,
      updatedAt: null,
    });
  });

  it("keeps the owner's key sealed and only says how it ends", async () => {
    const { status, body } = await owner('PUT', '/api/assistant/settings', {
      apiKey: ' sk-ant-api03-secretAbCd ',
      instructions: 'Si piden service, sumá revisión de frenos.',
      vocabulary: '',
    });

    expect(status).toBe(200);
    expect(body.data).toMatchObject({
      isConfigured: true,
      keyHint: 'AbCd',
      instructions: 'Si piden service, sumá revisión de frenos.',
      vocabulary: null,
    });
    expect(JSON.stringify(body)).not.toContain('sk-ant');
    const stored = testApp.assistantSettingsRepository.settings.get('shop-1');
    expect(stored?.encryptedApiKey).toBeTruthy();
    expect(stored?.encryptedApiKey).not.toContain('sk-ant');
  });

  it('keeps the key when a save leaves it out, and removes it with null', async () => {
    await owner('PUT', '/api/assistant/settings', { apiKey: 'sk-ant-api03-secretAbCd' });

    const kept = await owner('PUT', '/api/assistant/settings', { instructions: 'Hola' });
    const removed = await owner('PUT', '/api/assistant/settings', { apiKey: null });

    expect(kept.body.data).toMatchObject({ isConfigured: true, instructions: 'Hola' });
    expect(removed.body.data).toMatchObject({
      isConfigured: false,
      keyHint: null,
      instructions: 'Hola',
    });
  });

  it('lets only the owner change it', async () => {
    const { status } = await desk('PUT', '/api/assistant/settings', { apiKey: 'sk-ant-x' });

    expect(status).toBe(403);
  });

  it('keeps each shop to its own settings', async () => {
    await owner('PUT', '/api/assistant/settings', { apiKey: 'sk-ant-api03-secretAbCd' });
    const other = await testApp.signInAs('owner@shop-2.test');

    const { body } = await other('GET', '/api/assistant/settings');

    expect(body.data).toMatchObject({ isConfigured: false });
  });

  it('asks for a key before trying', async () => {
    const { status, body } = await owner('POST', '/api/assistant/try', { text: 'Service' });

    expect(status).toBe(409);
    expect(body.error?.code).toBe('AI_NOT_CONFIGURED');
  });

  it("tries a sample with the shop's key and instructions, without keeping it", async () => {
    await owner('PUT', '/api/assistant/settings', {
      apiKey: 'sk-ant-api03-secretAbCd',
      instructions: 'A los clientes de flota no les cobramos diagnóstico.',
    });
    testApp.intakeModel.answer = emptyAnswer;

    const { status, body } = await owner('POST', '/api/assistant/try', {
      text: 'Service de los 50 mil',
    });

    expect(status).toBe(200);
    expect(body.data).toMatchObject({
      complaint: 'Service de los 50.000',
      questions: ['¿Qué vehículo es?'],
    });
    const [request] = testApp.intakeModel.requests;
    expect(request?.apiKey).toBe('sk-ant-api03-secretAbCd');
    expect(request?.system.shop).toContain('no les cobramos diagnóstico');
    expect(testApp.intakeDraftRepository.drafts).toHaveLength(0);
  });

  it('lets only the owner try it', async () => {
    const { status } = await desk('POST', '/api/assistant/try', { text: 'Service' });

    expect(status).toBe(403);
  });
});
