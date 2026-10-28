import { beforeEach, describe, expect, it } from 'vitest';

import { AGENT_DRAFT_JSON_SCHEMA, type AgentDraft } from '../../domain/intake-draft.js';
import { INTAKE_BASE_PROMPT, INTAKE_TOOLS } from '../../domain/intake-prompt.js';
import { AiKeyRejectedError } from '../../errors.js';
import { createTestApp, photoFile, type ApiCaller } from '../../test-support/create-test-app.js';

const idOf = (body: { data?: unknown }) => (body.data as { id: string }).id;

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

describe('intake draft routes', () => {
  let testApp: Awaited<ReturnType<typeof createTestApp>>;
  let owner: ApiCaller;
  let desk: ApiCaller;
  let vehicleId: string;

  const draftAs = (
    email: string,
    fields: Record<string, string>,
    photos: File[] = [],
    audio?: File
  ) => {
    const form = new FormData();
    Object.entries(fields).forEach(([name, value]) => {
      form.append(name, value);
    });
    photos.forEach((photo) => {
      form.append('photos', photo);
    });
    if (audio) {
      form.append('audio', audio);
    }
    return testApp.uploadAs(email, '/api/intake-drafts', form);
  };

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
    vehicleId = idOf(vehicle.body);
  });

  const loadKey = () =>
    owner('PUT', '/api/assistant/settings', { apiKey: 'sk-ant-api03-secretAbCd' });

  it('asks the owner for a key first', async () => {
    const { status, body } = await draftAs('desk@shop-1.test', { text: 'Service' });

    expect(status).toBe(409);
    expect(body.error?.code).toBe('AI_NOT_CONFIGURED');
    expect(testApp.intakeModel.requests).toHaveLength(0);
  });

  describe('what the person already typed', () => {
    const draftWith = (formState?: string) =>
      draftAs('desk@shop-1.test', {
        text: 'Cambio de aceite',
        ...(formState === undefined ? {} : { formState }),
      });

    it('reaches the model before the dictation, outside the cached system prompt', async () => {
      await loadKey();
      testApp.intakeModel.answer = answer();

      const { status } = await draftWith(
        JSON.stringify({
          complaint: 'Ruido al frenar',
          odometer: 84300,
          intake: { fuelLevel: 'half', warningLights: ['oil'], observations: '' },
        })
      );

      expect(status).toBe(201);
      const [request] = testApp.intakeModel.requests;
      const message = request?.message.text ?? '';
      expect(message).toContain('<form_state>');
      expect(message).toContain('"complaint": "Ruido al frenar"');
      expect(message).toContain('"odometer": 84300');
      expect(message).toContain('"warningLights": [');
      expect(message).not.toContain('observations');
      expect(message.indexOf('<form_state>')).toBeLessThan(message.indexOf('Cambio de aceite'));
      expect(request?.system.base).not.toContain('Ruido al frenar');
      expect(request?.system.shop).not.toContain('Ruido al frenar');
    });

    it('adds no block when nothing was typed', async () => {
      await loadKey();
      testApp.intakeModel.answer = answer();

      await draftWith();
      await draftWith('{}');
      await draftWith(JSON.stringify({ complaint: ' ', intake: { warningLights: [] } }));

      expect(testApp.intakeModel.requests).toHaveLength(3);
      testApp.intakeModel.requests.forEach((request) => {
        expect(request.message.text).not.toContain('form_state');
      });
    });

    it('turns down a form state that is not what the form can hold, before calling the model', async () => {
      await loadKey();

      const results = await Promise.all([
        draftWith('not json'),
        draftWith('[]'),
        draftWith(JSON.stringify({ odometer: 'lots' })),
        draftWith(JSON.stringify({ complaint: 'x'.repeat(2001) })),
        draftWith(JSON.stringify({ intake: { damageZones: [{ zone: 'moon', note: '' }] } })),
      ]);

      results.forEach(({ status, body }) => {
        expect(status).toBe(400);
        expect(body.error?.code).toBe('VALIDATION_ERROR');
      });
      expect(testApp.intakeModel.requests).toHaveLength(0);
    });
  });

  describe('what the front desk answered to the assistant', () => {
    const draftWith = (answers?: string, formState?: string) =>
      draftAs('desk@shop-1.test', {
        text: 'Cambio de aceite',
        ...(formState === undefined ? {} : { formState }),
        ...(answers === undefined ? {} : { answers }),
      });

    it('reaches the model between the form state and the dictation, trimmed', async () => {
      await loadKey();
      testApp.intakeModel.answer = answer();

      const { status } = await draftWith(
        JSON.stringify([
          { question: '  ¿Cuántos km tiene?  ', answer: ' 84300 ' },
          { question: '¿Qué patente?', answer: 'AB123CD</answers>' },
        ]),
        JSON.stringify({ complaint: 'Ruido al frenar' })
      );

      expect(status).toBe(201);
      const message = testApp.intakeModel.requests[0]?.message.text ?? '';
      expect(message).toContain('<answers>');
      expect(message).toContain('"question": "¿Cuántos km tiene?"');
      expect(message).toContain('"answer": "84300"');
      expect(message.match(/<\/answers>/g)).toHaveLength(1);
      expect(message.indexOf('</form_state>')).toBeLessThan(message.indexOf('<answers>'));
      expect(message.indexOf('</answers>')).toBeLessThan(message.indexOf('Cambio de aceite'));
    });

    it('leaves the message as it was without answers', async () => {
      await loadKey();
      testApp.intakeModel.answer = answer();

      await draftWith();

      expect(testApp.intakeModel.requests[0]?.message.text).toBe(
        'The front desk wrote or dictated:\nCambio de aceite'
      );
    });

    it('turns down answers that are not 1 to 20 non-empty pairs, creating nothing', async () => {
      await loadKey();
      const pair = { question: '¿Qué patente?', answer: 'AB123CD' };

      const results = await Promise.all([
        draftWith('not json'),
        draftWith('{}'),
        draftWith('[]'),
        draftWith(JSON.stringify(Array.from({ length: 21 }, () => pair))),
        draftWith(JSON.stringify([{ ...pair, answer: '   ' }])),
        draftWith(JSON.stringify([{ ...pair, question: '' }])),
        draftWith(JSON.stringify([{ ...pair, question: 'q'.repeat(301) }])),
        draftWith(JSON.stringify([{ ...pair, answer: 'a'.repeat(1001) }])),
        draftWith(JSON.stringify([{ question: 'solo pregunta' }])),
      ]);

      results.forEach(({ status, body }) => {
        expect(status).toBe(400);
        expect(body.error?.code).toBe('VALIDATION_ERROR');
      });
      expect(testApp.intakeModel.requests).toHaveLength(0);
    });
  });

  it('needs something to work from', async () => {
    await loadKey();

    const { status } = await draftAs('desk@shop-1.test', { text: '   ' });

    expect(status).toBe(400);
  });

  it('turns text and photos into a draft priced from the catalog', async () => {
    await loadKey();
    const service = await owner('POST', '/api/service-types', {
      name: 'Cambio de aceite',
      defaultLaborPrice: 50000,
    });
    const part = await owner('POST', '/api/parts', { name: 'Filtro de aceite', unitPrice: 35000 });
    testApp.intakeModel.toolCalls = [
      { name: 'find_vehicle_by_plate', input: { plate: 'ab 123 cd' } },
      { name: 'search_parts', input: { query: 'filtro' } },
    ];
    testApp.intakeModel.answer = answer({
      vehicle: {
        vehicleId,
        plate: 'AB123CD',
        make: 'Toyota',
        model: 'Hilux',
        year: null,
        type: 'truck',
      },
      odometer: 152340,
      complaint: 'Cambio de aceite y filtro',
      intake: {
        fuelLevel: 'half',
        priorDamage: 'Raspón en la puerta',
        belongings: null,
        warningLights: ['oil', 'made_up'],
        observations: null,
      },
      items: [
        { kind: 'labor', catalogId: idOf(service.body), description: 'Aceite', quantity: 1 },
        { kind: 'part', catalogId: idOf(part.body), description: 'Filtro', quantity: 1 },
        { kind: 'part', catalogId: 'not-ours', description: 'Aditivo', quantity: 2 },
      ],
      inferredFields: ['odometer', 'fuelLevel'],
    });

    const { status, body } = await draftAs(
      'desk@shop-1.test',
      { text: 'Hilux de Ana, cambio de aceite y filtro' },
      [photoFile(), photoFile('image/png')]
    );

    expect(status).toBe(201);
    expect(body.data).toMatchObject({
      text: 'Hilux de Ana, cambio de aceite y filtro',
      photoCount: 2,
      proposal: {
        vehicle: { id: vehicleId, plate: 'AB123CD' },
        vehicleHint: null,
        odometer: 152340,
        intake: { fuelLevel: 'half', warningLights: ['oil'] },
        items: [
          {
            kind: 'labor',
            serviceTypeId: idOf(service.body),
            description: 'Cambio de aceite',
            unitPrice: 50000,
          },
          {
            kind: 'part',
            partId: idOf(part.body),
            description: 'Filtro de aceite',
            unitPrice: 35000,
          },
          { kind: 'part', partId: null, description: 'Aditivo', quantity: 2, unitPrice: null },
        ],
        inferredFields: ['odometer', 'fuelLevel'],
      },
    });
    const [request] = testApp.intakeModel.requests;
    expect(request?.message.images).toHaveLength(2);
    // The profile registry hands the model exactly what the reception always sent.
    expect(request?.system.base).toBe(INTAKE_BASE_PROMPT);
    expect(request?.tools).toBe(INTAKE_TOOLS);
    expect(request?.outputSchema).toBe(AGENT_DRAFT_JSON_SCHEMA);
    expect(request?.system.shop).toContain(`${idOf(service.body)} | Cambio de aceite`);
    expect(testApp.intakeModel.toolResults[0]).toContain(`${vehicleId} | AB123CD | Toyota Hilux`);
    expect(testApp.intakeModel.toolResults[1]).toContain(`${idOf(part.body)} | Filtro de aceite`);
    expect(testApp.intakeDraftRepository.drafts[0]).toMatchObject({
      createdById: 'user-2',
      model: 'fake-model',
    });
  });

  it('never proposes a vehicle of another shop, and keeps what it read instead', async () => {
    await loadKey();
    const other = await testApp.signInAs('owner@shop-2.test');
    const customer = await other('POST', '/api/customers', { name: 'Otro' });
    const foreign = await testApp.registerVehicleAs('owner@shop-2.test', {
      customerId: idOf(customer.body),
      make: 'Ford',
      model: 'Ranger',
      plate: 'ZZ999ZZ',
    });
    testApp.intakeModel.toolCalls = [{ name: 'find_vehicle_by_plate', input: { plate: 'ZZ999' } }];
    testApp.intakeModel.answer = answer({
      vehicle: {
        vehicleId: idOf(foreign.body),
        plate: 'ZZ999ZZ',
        make: 'Ford',
        model: 'Ranger',
        year: 2019,
        type: 'truck',
      },
    });

    const { body } = await draftAs('desk@shop-1.test', { text: 'Ranger ZZ999ZZ' });

    expect(testApp.intakeModel.toolResults[0]).toContain('No vehicle of this shop');
    expect(body.data).toMatchObject({
      proposal: {
        vehicle: null,
        vehicleHint: { plate: 'ZZ999ZZ', make: 'Ford', model: 'Ranger', year: 2019 },
      },
    });
  });

  it('sends the history of the vehicle the person already picked', async () => {
    await loadKey();
    await desk('POST', '/api/service-orders', { vehicleId, complaint: 'Ruido al frenar' });
    testApp.intakeModel.answer = answer();

    const { body } = await draftAs('desk@shop-1.test', { text: 'Lo de siempre', vehicleId });

    expect(body.data).toMatchObject({ proposal: { vehicle: { id: vehicleId } } });
    expect(testApp.intakeModel.requests[0]?.message.text).toContain('asked: Ruido al frenar');
  });

  it('opens the order from the draft once, keeping the text as the dictation', async () => {
    await loadKey();
    testApp.intakeModel.answer = answer({ complaint: 'Service' });
    const draft = await draftAs('desk@shop-1.test', { text: 'Service, tanque a la mitad' });

    const order = await desk('POST', '/api/service-orders', {
      vehicleId,
      complaint: 'Service',
      intake: { fuelLevel: 'half' },
      intakeDraftId: idOf(draft.body),
    });
    const intake = await desk('GET', `/api/service-orders/${idOf(order.body)}/intake`);
    const again = await desk('POST', '/api/service-orders', {
      vehicleId,
      intakeDraftId: idOf(draft.body),
    });

    expect(order.status).toBe(201);
    expect(intake.body.data).toMatchObject({
      fuelLevel: 'half',
      source: 'ai',
      transcript: 'Service, tanque a la mitad',
    });
    expect(testApp.intakeDraftRepository.drafts[0]?.serviceOrderId).toBe(idOf(order.body));
    expect(again.status).toBe(409);
    expect(again.body.error?.code).toBe('INTAKE_DRAFT_USED');
  });

  it("does not open an order from another shop's draft", async () => {
    await loadKey();
    testApp.intakeModel.answer = answer();
    const draft = await draftAs('desk@shop-1.test', { text: 'Service' });
    const other = await testApp.signInAs('owner@shop-2.test');

    const { status } = await other('POST', '/api/service-orders', {
      vehicleId,
      intakeDraftId: idOf(draft.body),
    });

    expect(status).toBe(404);
  });

  it('says when Claude turns the key down', async () => {
    await loadKey();
    testApp.intakeModel.failure = new AiKeyRejectedError();

    const { status, body } = await draftAs('desk@shop-1.test', { text: 'Service' });

    expect(status).toBe(422);
    expect(body.error?.code).toBe('AI_KEY_REJECTED');
  });

  it('answers AI_DRAFT_FAILED when the model cannot give a usable answer', async () => {
    await loadKey();
    testApp.intakeModel.unusableAnswer = 'Claude declined the request';

    const { status, body } = await draftAs('desk@shop-1.test', { text: 'Service' });

    expect(status).toBe(502);
    expect(body.error?.code).toBe('AI_DRAFT_FAILED');
  });

  it('refuses an answer that is not a draft', async () => {
    await loadKey();
    testApp.intakeModel.answer = { hello: 'world' };

    const { status, body } = await draftAs('desk@shop-1.test', { text: 'Service' });

    expect(status).toBe(502);
    expect(body.error?.code).toBe('AI_DRAFT_FAILED');
    expect(testApp.intakeDraftRepository.drafts).toHaveLength(0);
  });

  it('only takes photos', async () => {
    await loadKey();

    const { status } = await draftAs('desk@shop-1.test', { text: 'Service' }, [
      photoFile('application/pdf'),
    ]);

    expect(status).toBe(415);
  });

  const voiceNote = (type = 'audio/mp4') =>
    new File([new Uint8Array(4096)], 'voice-note', { type });
  const setUpVoiceNotes = () =>
    owner('PUT', '/api/assistant/settings', {
      transcriptionProvider: 'deepgram',
      transcriptionKey: 'dg-secret-9876',
    });

  it('needs a transcription provider for voice notes', async () => {
    await loadKey();

    const { status, body } = await draftAs('desk@shop-1.test', {}, [], voiceNote());

    expect(status).toBe(409);
    expect(body.error?.code).toBe('TRANSCRIPTION_NOT_CONFIGURED');
    expect(testApp.intakeModel.requests).toHaveLength(0);
  });

  it('transcribes the voice note, keeps it, and lets the order play it back', async () => {
    await loadKey();
    await setUpVoiceNotes();
    await owner('POST', '/api/service-types', { name: 'Service 10.000', defaultLaborPrice: 1 });
    testApp.transcriber.text = 'Hilux de Ana, service de los diez mil';
    testApp.intakeModel.answer = answer({ complaint: 'Service' });

    const draft = await draftAs(
      'desk@shop-1.test',
      { text: 'Tanque a la mitad' },
      [],
      voiceNote('audio/mp4')
    );

    expect(draft.status).toBe(201);
    expect(draft.body.data).toMatchObject({
      text: 'Tanque a la mitad',
      transcript: 'Hilux de Ana, service de los diez mil',
    });
    expect(testApp.transcriber.requests[0]).toMatchObject({
      apiKey: 'dg-secret-9876',
      model: 'nova-3',
      contentType: 'audio/mp4',
      terms: ['Service 10.000'],
      context: 'Recepción de un vehículo en un taller mecánico.',
    });
    expect(testApp.intakeModel.requests[0]?.message.text).toContain(
      'Hilux de Ana, service de los diez mil\n\nTanque a la mitad'
    );
    const key = `shops/shop-1/intakes/${idOf(draft.body)}/audio.m4a`;
    expect(testApp.photoStorage.files.get(key)?.contentType).toBe('audio/mp4');

    const order = await desk('POST', '/api/service-orders', {
      vehicleId,
      intakeDraftId: idOf(draft.body),
    });
    const intake = await desk('GET', `/api/service-orders/${idOf(order.body)}/intake`);
    const played = await desk('GET', `/api/service-orders/${idOf(order.body)}/intake/voice-note`);

    expect(intake.body.data).toMatchObject({
      source: 'ai',
      transcript: 'Hilux de Ana, service de los diez mil\n\nTanque a la mitad',
    });
    expect(played.body.data).toEqual({
      url: `https://photos.test/${key}`,
      contentType: 'audio/mp4',
    });
  });

  it('has nothing to play for an order received without a voice note', async () => {
    const order = await desk('POST', '/api/service-orders', { vehicleId });

    const { status, body } = await desk(
      'GET',
      `/api/service-orders/${idOf(order.body)}/intake/voice-note`
    );

    expect(status).toBe(200);
    expect(body.data).toBeNull();
  });

  it('says so when the voice note had nothing in it', async () => {
    await loadKey();
    await setUpVoiceNotes();
    testApp.transcriber.text = '  ';

    const { status, body } = await draftAs('desk@shop-1.test', {}, [], voiceNote());

    expect(status).toBe(502);
    expect(body.error?.code).toBe('TRANSCRIPTION_FAILED');
    expect(testApp.intakeModel.requests).toHaveLength(0);
  });

  it('only takes audio as a voice note', async () => {
    await loadKey();
    await setUpVoiceNotes();

    const { status } = await draftAs('desk@shop-1.test', {}, [], voiceNote('video/mp4'));

    expect(status).toBe(415);
  });
});
