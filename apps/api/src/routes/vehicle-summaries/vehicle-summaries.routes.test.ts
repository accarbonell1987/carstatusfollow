import { beforeEach, describe, expect, it } from 'vitest';

import { SpeechKeyRejectedError } from '../../errors.js';
import { createTestApp, type ApiCaller } from '../../test-support/create-test-app.js';

const idOf = (body: { data?: unknown }) => (body.data as { id: string }).id;

describe('vehicle summary routes', () => {
  let testApp: Awaited<ReturnType<typeof createTestApp>>;
  let owner: ApiCaller;
  let desk: ApiCaller;
  let vehicleId: string;

  const visit = async (description: string) => {
    const order = await owner('POST', '/api/service-orders', {
      vehicleId,
      odometerIn: 87400,
      complaint: 'Ruido al frenar',
    });
    await owner('POST', `/api/service-orders/${idOf(order.body)}/items`, {
      kind: 'labor',
      description,
      quantity: 1,
      unitPrice: 150000,
    });
    return idOf(order.body);
  };
  const loadKey = () =>
    owner('PUT', '/api/assistant/settings', { apiKey: 'sk-ant-api03-secretAbCd' });

  beforeEach(async () => {
    testApp = await createTestApp();
    owner = await testApp.signInAs('owner@shop-1.test');
    desk = await testApp.signInAs('desk@shop-1.test');
    const customer = await owner('POST', '/api/customers', { name: 'Ana Pérez' });
    const vehicle = await testApp.registerVehicleAs('owner@shop-1.test', {
      customerId: idOf(customer.body),
      make: 'Toyota',
      model: 'Corolla',
      plate: 'AB123CD',
    });
    vehicleId = idOf(vehicle.body);
  });

  it('has nothing until someone asks', async () => {
    const { status, body } = await desk('GET', `/api/vehicles/${vehicleId}/summary`);

    expect(status).toBe(200);
    expect(body.data).toBeNull();
  });

  it('needs visits to summarize', async () => {
    await loadKey();

    const { status, body } = await desk('POST', `/api/vehicles/${vehicleId}/summary`);

    expect(status).toBe(409);
    expect(body.error?.code).toBe('NOTHING_TO_SUMMARIZE');
    expect(testApp.summaryModel.requests).toHaveLength(0);
  });

  it("summarizes with the shop's key, without prices, and asks again only when the history changes", async () => {
    await loadKey();
    await visit('Cambio de pastillas delanteras');
    testApp.summaryModel.answer = {
      summary: '  Corolla que viene seguido por los frenos.  ',
      alerts: ['Tercer cambio de pastillas en un año.', '  '],
    };

    const first = await desk('POST', `/api/vehicles/${vehicleId}/summary`);
    const again = await desk('POST', `/api/vehicles/${vehicleId}/summary`);

    expect(first.status).toBe(200);
    expect(first.body.data).toMatchObject({
      text: 'Corolla que viene seguido por los frenos.',
      alerts: ['Tercer cambio de pastillas en un año.'],
      isCurrent: true,
      hasAudio: false,
    });
    expect(again.body.data).toMatchObject({ id: idOf(first.body) });
    expect(testApp.summaryModel.requests).toHaveLength(1);
    const [request] = testApp.summaryModel.requests;
    expect(request?.apiKey).toBe('sk-ant-api03-secretAbCd');
    expect(request?.history).toContain('Cambio de pastillas delanteras x1');
    expect(request?.history).toContain('asked: Ruido al frenar');
    expect(request?.history).not.toContain('150000');

    await visit('Alineación');
    const stale = await desk('GET', `/api/vehicles/${vehicleId}/summary`);
    const fresh = await desk('POST', `/api/vehicles/${vehicleId}/summary`);

    expect(stale.body.data).toMatchObject({ isCurrent: false });
    expect(fresh.body.data).toMatchObject({ isCurrent: true });
    expect(testApp.summaryModel.requests).toHaveLength(2);
  });

  it('asks for the Claude key first', async () => {
    await visit('Service');

    const { status, body } = await desk('POST', `/api/vehicles/${vehicleId}/summary`);

    expect(status).toBe(409);
    expect(body.error?.code).toBe('AI_NOT_CONFIGURED');
  });

  it('summarizes with OpenAI on the voice section key, and its default model', async () => {
    await owner('PUT', '/api/assistant/settings', {
      transcriptionProvider: 'openai',
      transcriptionKey: 'sk-openai-1234',
      summaryProvider: 'openai',
    });
    await visit('Service');

    const { status } = await desk('POST', `/api/vehicles/${vehicleId}/summary`);

    expect(status).toBe(200);
    expect(testApp.summaryModel.requests[0]).toMatchObject({
      apiKey: 'sk-openai-1234',
      model: 'gpt-5.6-luna',
    });
  });

  it('answers questions with DeepSeek on its own key, without asking for Claude', async () => {
    const saved = await owner('PUT', '/api/assistant/settings', {
      summaryProvider: 'deepseek',
      deepseekKey: 'sk-deepseek-9876',
    });
    await visit('Service');
    testApp.summaryModel.answer = { answer: 'Le cambiaron el aceite.', orderNumbers: [] };

    const { status } = await desk('POST', `/api/vehicles/${vehicleId}/questions`, {
      question: '¿Qué le hicieron?',
    });

    expect(saved.body.data).toMatchObject({
      isConfigured: false,
      summary: { provider: 'deepseek', model: null, isConfigured: true },
      deepseek: { isConfigured: true, keyHint: '9876' },
    });
    expect(JSON.stringify(saved.body)).not.toContain('sk-deepseek');
    expect(status).toBe(200);
    expect(testApp.summaryModel.requests[0]).toMatchObject({
      apiKey: 'sk-deepseek-9876',
      model: 'deepseek-flash',
    });
  });

  it('asks for the key of the provider the owner picked', async () => {
    await loadKey();
    await owner('PUT', '/api/assistant/settings', { summaryProvider: 'deepseek' });
    await visit('Service');

    const { status, body } = await desk('POST', `/api/vehicles/${vehicleId}/summary`);

    expect(status).toBe(409);
    expect(body.error).toMatchObject({
      code: 'AI_PROVIDER_NOT_CONFIGURED',
      details: { provider: 'DeepSeek' },
    });
  });

  it('refuses an answer that is not a summary', async () => {
    await loadKey();
    await visit('Service');
    testApp.summaryModel.answer = { hello: 'world' };

    const { status, body } = await desk('POST', `/api/vehicles/${vehicleId}/summary`);

    expect(status).toBe(502);
    expect(body.error?.code).toBe('AI_SUMMARY_FAILED');
  });

  it("keeps each shop's vehicles to itself", async () => {
    const other = await testApp.signInAs('owner@shop-2.test');

    const { status } = await other('POST', `/api/vehicles/${vehicleId}/summary`);

    expect(status).toBe(404);
  });

  it('needs a voice provider to read it aloud', async () => {
    await loadKey();
    await visit('Service');

    const { status, body } = await desk('POST', `/api/vehicles/${vehicleId}/summary/audio`);

    expect(status).toBe(409);
    expect(body.error?.code).toBe('SPEECH_NOT_CONFIGURED');
  });

  it('reads it aloud once with the voice note key, and keeps the audio until the history changes', async () => {
    await owner('PUT', '/api/assistant/settings', {
      apiKey: 'sk-ant-api03-secretAbCd',
      transcriptionProvider: 'openai',
      transcriptionKey: 'sk-openai-1234',
      speechProvider: 'openai',
      speechVoice: 'sage',
    });
    await visit('Service');
    testApp.summaryModel.answer = { summary: 'Todo en orden.', alerts: ['Revisar batería.'] };

    const first = await desk('POST', `/api/vehicles/${vehicleId}/summary/audio`);
    const again = await desk('POST', `/api/vehicles/${vehicleId}/summary/audio`);

    expect(first.status).toBe(200);
    const { url, contentType } = first.body.data as { url: string; contentType: string };
    expect(contentType).toBe('audio/mpeg');
    expect(url).toMatch(/^https:\/\/photos\.test\/shops\/shop-1\/vehicles\/.+\/summary\/.+\.mp3$/);
    expect(again.body.data).toEqual(first.body.data);
    expect(testApp.speechSynthesizer.requests).toEqual([
      {
        apiKey: 'sk-openai-1234',
        model: 'gpt-4o-mini-tts',
        voice: 'sage',
        text: 'Todo en orden. Revisar batería.',
      },
    ]);

    await visit('Alineación');
    await desk('POST', `/api/vehicles/${vehicleId}/summary/audio`);

    expect(testApp.speechSynthesizer.requests).toHaveLength(2);
    expect(
      [...testApp.photoStorage.files.keys()].filter((key) => key.endsWith('.mp3'))
    ).toHaveLength(1);
  });

  it('says when the voice provider turns the key down', async () => {
    await owner('PUT', '/api/assistant/settings', {
      apiKey: 'sk-ant-api03-secretAbCd',
      speechProvider: 'openai',
      speechKey: 'sk-openai-5678',
    });
    await visit('Service');
    testApp.speechSynthesizer.failure = new SpeechKeyRejectedError();

    const { status, body } = await desk('POST', `/api/vehicles/${vehicleId}/summary/audio`);

    expect(status).toBe(422);
    expect(body.error?.code).toBe('SPEECH_KEY_REJECTED');
  });
  it("counts each summary and question in the owner's usage, even one it could not use", async () => {
    await loadKey();
    await visit('Cambio de pastillas delanteras');
    testApp.summaryModel.answer = { summary: 'Frenos al día.', alerts: [] };
    await desk('POST', `/api/vehicles/${vehicleId}/summary`);
    testApp.summaryModel.answer = { answer: 'Sí.', orderNumbers: [] };
    await desk('POST', `/api/vehicles/${vehicleId}/questions`, { question: '¿Frenos?' });
    testApp.summaryModel.answer = { nothing: true };
    await desk('POST', `/api/vehicles/${vehicleId}/questions`, { question: '¿Aceite?' });

    const { body } = await owner('GET', '/api/assistant/usage');

    const tokens = (runs: number) => ({ input: 80 * runs, output: 40 * runs, cacheRead: 0 });
    expect((body.data as { byTask: unknown[] }).byTask).toEqual([
      { task: 'summary', provider: null, model: 'fake-model', runs: 1, tokens: tokens(1) },
      { task: 'question', provider: null, model: 'fake-model', runs: 2, tokens: tokens(2) },
    ]);
    expect(body.data).toMatchObject({ drafts: 0, tokens: tokens(3) });
  });

  describe('questions about the history', () => {
    const ask = (question: string) =>
      desk('POST', `/api/vehicles/${vehicleId}/questions`, { question });

    it('answers citing the orders it read, only those of the vehicle', async () => {
      await loadKey();
      const orderId = await visit('Cambio de correa de distribución');
      const order = await desk('GET', `/api/service-orders/${orderId}`);
      const number = (order.body.data as { number: number }).number;
      testApp.summaryModel.answer = {
        answer: '  Se cambió la correa el 3 de marzo, a unos 87.000 km.  ',
        orderNumbers: [number, number, 999],
      };

      const { status, body } = await ask('  ¿Cuándo se cambió la correa?  ');

      expect(status).toBe(200);
      expect(body.data).toEqual({
        question: '¿Cuándo se cambió la correa?',
        answer: 'Se cambió la correa el 3 de marzo, a unos 87.000 km.',
        orders: [{ id: orderId, number, openedAt: expect.any(String) as string }],
      });
      const request = testApp.summaryModel.requests.at(-1);
      expect(request?.question).toBe('¿Cuándo se cambió la correa?');
      expect(request?.history).toContain('Cambio de correa de distribución x1');
      expect(request?.history).not.toContain('150000');
    });

    it('needs visits and a question', async () => {
      await loadKey();

      const empty = await ask('¿Qué aceite usa?');
      await visit('Service');
      const blank = await ask('   ');

      expect(empty.status).toBe(409);
      expect(empty.body.error?.code).toBe('NOTHING_TO_SUMMARIZE');
      expect(blank.status).toBe(400);
      expect(testApp.summaryModel.requests).toHaveLength(0);
    });

    it('refuses an answer outside the schema', async () => {
      await loadKey();
      await visit('Service');
      testApp.summaryModel.answer = { summary: 'Otra cosa', alerts: [] };

      const { status, body } = await ask('¿Qué aceite usa?');

      expect(status).toBe(502);
      expect(body.error?.code).toBe('AI_ANSWER_FAILED');
    });
  });
});
