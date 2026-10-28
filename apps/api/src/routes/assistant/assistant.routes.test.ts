import { beforeEach, describe, expect, it } from 'vitest';

import { TranscriptionKeyRejectedError } from '../../errors.js';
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
      transcription: { provider: 'browser', isConfigured: false, keyHint: null, model: null },
      speech: {
        provider: 'browser',
        isConfigured: false,
        keyHint: null,
        voice: null,
        usesTranscriptionKey: false,
      },
      reception: { provider: 'claude', model: null, isConfigured: false },
      summary: { provider: 'claude', model: null, isConfigured: false },
      deepseek: { isConfigured: false, keyHint: null },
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

  it.each([
    ['apiKey', { apiKey: 'sk-ant-api03-secretA¡™¡' }],
    ['apiKey', { apiKey: 'sk-ant-api03 secretAbCd' }],
    ['transcriptionKey', { transcriptionProvider: 'openai', transcriptionKey: 'sk-ñ' }],
    ['speechKey', { speechProvider: 'openai', speechKey: 'sk-a\u200Bb' }],
  ])('refuses a %s a key cannot be and stores nothing', async (field, changes) => {
    const { status, body } = await owner('PUT', '/api/assistant/settings', changes);

    expect(status).toBe(400);
    expect(body.error).toMatchObject({ code: 'AI_KEY_MALFORMED', details: { field } });
    expect(testApp.assistantSettingsRepository.settings.get('shop-1')).toBeUndefined();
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
    // A sample has no form behind it.
    expect(request?.message.text).not.toContain('form_state');
    expect(testApp.intakeDraftRepository.drafts).toHaveLength(0);
  });

  it("tries with the provider the owner picked for the reception, and the owner's words", async () => {
    await owner('PUT', '/api/assistant/settings', {
      instructions: 'A los clientes de flota no les cobramos diagnóstico.',
      receptionProvider: 'deepseek',
      deepseekKey: 'sk-deepseek-9876',
    });
    testApp.intakeModel.answer = emptyAnswer;

    const { status } = await owner('POST', '/api/assistant/try', { text: 'Service' });

    expect(status).toBe(200);
    const [request] = testApp.intakeModel.requests;
    expect(request).toMatchObject({ apiKey: 'sk-deepseek-9876', model: 'deepseek-flash' });
    expect(request?.system.shop).toContain('no les cobramos diagnóstico');
  });

  it('asks for the key of the provider picked for the reception', async () => {
    await owner('PUT', '/api/assistant/settings', {
      apiKey: 'sk-ant-api03-secretAbCd',
      receptionProvider: 'openai',
    });

    const { status, body } = await owner('POST', '/api/assistant/try', { text: 'Service' });

    expect(status).toBe(409);
    expect(body.error).toMatchObject({
      code: 'AI_PROVIDER_NOT_CONFIGURED',
      details: { provider: 'OpenAI' },
    });
  });

  it('lets only the owner try it', async () => {
    const { status } = await desk('POST', '/api/assistant/try', { text: 'Service' });

    expect(status).toBe(403);
  });

  it("seals the transcription provider's key, and drops it when the provider changes", async () => {
    const saved = await owner('PUT', '/api/assistant/settings', {
      transcriptionProvider: 'deepgram',
      transcriptionKey: 'dg-secret-9876',
    });
    const changed = await owner('PUT', '/api/assistant/settings', {
      transcriptionProvider: 'openai',
    });

    expect(saved.body.data).toMatchObject({
      transcription: { provider: 'deepgram', isConfigured: true, keyHint: '9876', model: null },
    });
    expect(JSON.stringify(saved.body)).not.toContain('dg-secret');
    expect(
      testApp.assistantSettingsRepository.settings.get('shop-1')?.encryptedTranscriptionKey
    ).toBeNull();
    expect(changed.body.data).toMatchObject({
      transcription: { provider: 'openai', isConfigured: false, keyHint: null },
    });
  });

  it('keeps no key for the phone dictation', async () => {
    const { body } = await owner('PUT', '/api/assistant/settings', {
      transcriptionProvider: 'browser',
      transcriptionKey: 'anything',
    });

    expect(body.data).toMatchObject({ transcription: { provider: 'browser', keyHint: null } });
  });

  const tryTranscription = (email: string, file: File) => {
    const form = new FormData();
    form.append('audio', file);
    return testApp.uploadAs(email, '/api/assistant/try-transcription', form);
  };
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
  const useOpenAi = () =>
    owner('PUT', '/api/assistant/settings', {
      transcriptionProvider: 'openai',
      transcriptionKey: 'sk-openai-1234',
    });

  it('tells the transcriber which view is dictating, or that it is any shop view', async () => {
    await useOpenAi();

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
    await useOpenAi();

    const { status } = await dictateAs('desk@shop-1.test', 'diagnosis');

    expect(status).toBe(200);
    expect(testApp.transcriber.requests.map((request) => request.context)).toEqual([
      'Diagnóstico de un vehículo en un taller mecánico.',
    ]);
  });

  it('rejects a profile it does not have, before it reaches the provider', async () => {
    await useOpenAi();

    const { status, body } = await dictateAs('desk@shop-1.test', 'astrology');

    expect(status).toBe(400);
    expect(body.error?.code).toBe('VALIDATION_ERROR');
    expect(testApp.transcriber.requests).toHaveLength(0);
  });

  it("lets any staff member dictate with the shop's provider", async () => {
    const dictate = (email: string) => dictateAs(email);
    const before = await dictate('desk@shop-1.test');
    await owner('PUT', '/api/assistant/settings', {
      transcriptionProvider: 'openai',
      transcriptionKey: 'sk-openai-1234',
    });
    testApp.transcriber.text = 'deja la llave de rueda';

    const { status, body } = await dictate('desk@shop-1.test');

    expect(before.status).toBe(409);
    expect(before.body.error?.code).toBe('TRANSCRIPTION_NOT_CONFIGURED');
    expect(status).toBe(200);
    expect(body.data).toEqual({ text: 'deja la llave de rueda' });
  });

  it('asks for a transcription provider before trying one', async () => {
    const { status, body } = await tryTranscription('owner@shop-1.test', voiceNote());

    expect(status).toBe(409);
    expect(body.error?.code).toBe('TRANSCRIPTION_NOT_CONFIGURED');
  });

  it("transcribes a sample with the shop's provider and words", async () => {
    await owner('PUT', '/api/assistant/settings', {
      vocabulary: 'chapería = carrocería, tren delantero',
      transcriptionProvider: 'openai',
      transcriptionKey: 'sk-openai-1234',
      transcriptionModel: 'gpt-4o-transcribe',
    });
    testApp.transcriber.text = 'Hilux con ruido en el tren delantero';

    const { status, body } = await tryTranscription('owner@shop-1.test', voiceNote());

    expect(status).toBe(200);
    expect(body.data).toEqual({ text: 'Hilux con ruido en el tren delantero' });
    const [request] = testApp.transcriber.requests;
    expect(request).toMatchObject({
      apiKey: 'sk-openai-1234',
      model: 'gpt-4o-transcribe',
      contentType: 'audio/webm',
    });
    expect(request?.terms).toEqual(['chapería', 'carrocería', 'tren delantero']);
    // The owner's try belongs to no view.
    expect(request?.context).toBe('Dictado en un taller mecánico.');
  });

  it('says when the provider turns the key down', async () => {
    await owner('PUT', '/api/assistant/settings', {
      transcriptionProvider: 'deepgram',
      transcriptionKey: 'dg-secret-9876',
    });
    testApp.transcriber.failure = new TranscriptionKeyRejectedError();

    const { status, body } = await tryTranscription('owner@shop-1.test', voiceNote());

    expect(status).toBe(422);
    expect(body.error?.code).toBe('TRANSCRIPTION_KEY_REJECTED');
  });

  it('only takes audio, and only from the owner', async () => {
    await owner('PUT', '/api/assistant/settings', {
      transcriptionProvider: 'deepgram',
      transcriptionKey: 'dg-secret-9876',
    });

    const notAudio = await tryTranscription('owner@shop-1.test', voiceNote('image/png'));
    const byDesk = await tryTranscription('desk@shop-1.test', voiceNote());

    expect(notAudio.status).toBe(415);
    expect(notAudio.body.error?.code).toBe('AUDIO_TYPE_NOT_ALLOWED');
    expect(byDesk.status).toBe(403);
  });

  it('reads a sample aloud with its own key or the voice note one', async () => {
    const before = await owner('POST', '/api/assistant/try-speech', { text: 'Hola' });
    await owner('PUT', '/api/assistant/settings', {
      transcriptionProvider: 'openai',
      transcriptionKey: 'sk-openai-1234',
      speechProvider: 'openai',
    });
    const settings = await owner('GET', '/api/assistant/settings');

    const { status, body } = await owner('POST', '/api/assistant/try-speech', {
      text: 'El Corolla está al día.',
    });
    const byDesk = await desk('POST', '/api/assistant/try-speech', { text: 'Hola' });

    expect(before.body.error?.code).toBe('SPEECH_NOT_CONFIGURED');
    expect(settings.body.data).toMatchObject({
      speech: { provider: 'openai', isConfigured: true, usesTranscriptionKey: true },
    });
    expect(status).toBe(200);
    expect((body.data as { audio: string }).audio).toBe('data:audio/mpeg;base64,SUQz');
    expect(testApp.speechSynthesizer.requests[0]).toMatchObject({
      apiKey: 'sk-openai-1234',
      voice: 'coral',
      text: 'El Corolla está al día.',
    });
    expect(byDesk.status).toBe(403);
  });
});
