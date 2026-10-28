import { beforeEach, describe, expect, it } from 'vitest';

import { createPlatformAi } from '../../lib/platform-ai.js';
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

  it("says which of the platform's models does each task, and never a key", async () => {
    const { status, body } = await desk('GET', '/api/assistant/settings');

    expect(status).toBe(200);
    expect(body.data).toEqual({
      instructions: null,
      vocabulary: null,
      reception: {
        provider: 'claude',
        model: 'claude-opus-5-5',
        isConfigured: true,
        readsImages: true,
      },
      summary: {
        provider: 'claude',
        model: 'claude-opus-5-5',
        isConfigured: true,
        readsImages: true,
      },
      transcription: { provider: 'openai', isConfigured: true },
      speech: { provider: 'openai', isConfigured: true },
      updatedAt: null,
    });
    expect(JSON.stringify(body)).not.toContain('platform');
  });

  it('turns each task off when the platform has no key for it', async () => {
    const offline = await createTestApp({ platformAi: createPlatformAi({}) });
    const caller = await offline.signInAs('owner@shop-1.test');

    const settings = await caller('GET', '/api/assistant/settings');
    const tried = await caller('POST', '/api/assistant/try', { text: 'Service' });
    const form = new FormData();
    form.append('audio', voiceNote());
    const dictated = await offline.uploadAs('owner@shop-1.test', '/api/assistant/transcribe', form);

    expect(settings.body.data).toMatchObject({
      reception: { isConfigured: false },
      summary: { isConfigured: false },
      transcription: { provider: 'browser', isConfigured: false },
      speech: { provider: 'browser', isConfigured: false },
    });
    expect(tried.status).toBe(409);
    expect(tried.body.error?.code).toBe('AI_NOT_CONFIGURED');
    expect(dictated.body.error?.code).toBe('TRANSCRIPTION_NOT_CONFIGURED');
  });

  it("keeps the owner's instructions and words, and blanks as nothing", async () => {
    const saved = await owner('PUT', '/api/assistant/settings', {
      instructions: 'Si piden service, sumá revisión de frenos.',
      vocabulary: '',
    });
    const kept = await owner('PUT', '/api/assistant/settings', { vocabulary: 'chapería' });

    expect(saved.status).toBe(200);
    expect(saved.body.data).toMatchObject({
      instructions: 'Si piden service, sumá revisión de frenos.',
      vocabulary: null,
    });
    expect(kept.body.data).toMatchObject({
      instructions: 'Si piden service, sumá revisión de frenos.',
      vocabulary: 'chapería',
    });
  });

  it('lets only the owner change it', async () => {
    const { status } = await desk('PUT', '/api/assistant/settings', { instructions: 'Hola' });

    expect(status).toBe(403);
  });

  it('keeps each shop to its own settings', async () => {
    await owner('PUT', '/api/assistant/settings', { instructions: 'Hola' });
    const other = await testApp.signInAs('owner@shop-2.test');

    const { body } = await other('GET', '/api/assistant/settings');

    expect(body.data).toMatchObject({ instructions: null });
  });

  it("tries a sample on the platform's model with the shop's instructions, without keeping it", async () => {
    await owner('PUT', '/api/assistant/settings', {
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
    expect(request).toMatchObject({ apiKey: 'sk-ant-platform', model: 'claude-opus-5-5' });
    expect(request?.system.shop).toContain('no les cobramos diagnóstico');
    // A sample has no form behind it.
    expect(request?.message.text).not.toContain('form_state');
    expect(testApp.intakeDraftRepository.drafts).toHaveLength(0);
  });

  it('runs the reception on the model the platform picked', async () => {
    const onDeepSeek = await createTestApp({
      platformAi: createPlatformAi({
        DEEPSEEK_API_KEY: 'sk-deepseek-platform',
        AI_RECEPTION_MODEL: 'deepseek-flash',
      }),
    });
    const caller = await onDeepSeek.signInAs('owner@shop-1.test');
    onDeepSeek.intakeModel.answer = emptyAnswer;

    const { status } = await caller('POST', '/api/assistant/try', { text: 'Service' });

    expect(status).toBe(200);
    expect(onDeepSeek.intakeModel.requests[0]).toMatchObject({
      apiKey: 'sk-deepseek-platform',
      model: 'deepseek-flash',
    });
  });

  it('lets only the owner try it', async () => {
    const { status } = await desk('POST', '/api/assistant/try', { text: 'Service' });

    expect(status).toBe(403);
  });

  const voiceNote = (type = 'audio/webm;codecs=opus') =>
    new File([new Uint8Array(2048)], 'voice-note', { type });

  const dictateAs = (email: string, profile?: string) => {
    const form = new FormData();
    form.append('audio', voiceNote());
    if (profile !== undefined) {
      form.append('profile', profile);
    }
    return testApp.uploadAs(email, '/api/assistant/transcribe', form);
  };

  it('tells the transcriber which view is dictating, or that it is any shop view', async () => {
    const named = await dictateAs('desk@shop-1.test', 'intake');
    const unnamed = await dictateAs('desk@shop-1.test');

    expect(named.status).toBe(200);
    expect(unnamed.status).toBe(200);
    expect(testApp.transcriber.requests.map((request) => request.context)).toEqual([
      'Recepción de un vehículo en un taller mecánico.',
      'Dictado en un taller mecánico.',
    ]);
  });

  it('tells the transcriber it is hearing a diagnosis', async () => {
    const { status } = await dictateAs('desk@shop-1.test', 'diagnosis');

    expect(status).toBe(200);
    expect(testApp.transcriber.requests.map((request) => request.context)).toEqual([
      'Diagnóstico de un vehículo en un taller mecánico.',
    ]);
  });

  it('rejects a profile it does not have, before it reaches the provider', async () => {
    const { status, body } = await dictateAs('desk@shop-1.test', 'astrology');

    expect(status).toBe(400);
    expect(body.error?.code).toBe('VALIDATION_ERROR');
    expect(testApp.transcriber.requests).toHaveLength(0);
  });

  it("lets any staff member dictate with the platform's provider and the shop's words", async () => {
    await owner('PUT', '/api/assistant/settings', {
      vocabulary: 'chapería = carrocería, tren delantero',
    });
    testApp.transcriber.text = 'deja la llave de rueda';

    const { status, body } = await dictateAs('desk@shop-1.test');

    expect(status).toBe(200);
    expect(body.data).toEqual({ text: 'deja la llave de rueda' });
    const [request] = testApp.transcriber.requests;
    expect(request).toMatchObject({ apiKey: 'sk-openai-platform', contentType: 'audio/webm' });
    expect(request?.terms).toEqual(['chapería', 'carrocería', 'tren delantero']);
  });

  it('only takes audio', async () => {
    const form = new FormData();
    form.append('audio', voiceNote('image/png'));

    const { status, body } = await testApp.uploadAs(
      'desk@shop-1.test',
      '/api/assistant/transcribe',
      form
    );

    expect(status).toBe(415);
    expect(body.error?.code).toBe('AUDIO_TYPE_NOT_ALLOWED');
  });
});
