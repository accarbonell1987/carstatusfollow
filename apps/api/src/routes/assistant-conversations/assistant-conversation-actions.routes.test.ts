import { beforeEach, describe, expect, it } from 'vitest';

import type { MessageAction } from '../../domain/assistant-conversation.js';
import type { PlanModule } from '../../domain/plan.js';
import { createTestApp, type ApiCaller } from '../../test-support/create-test-app.js';

type TestApp = Awaited<ReturnType<typeof createTestApp>>;

interface MessageDto {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  actions: MessageAction[];
}
interface Started {
  conversation: { id: string };
  messages: MessageDto[];
}

const idOf = (body: { data?: unknown }) => (body.data as { id: string }).id;
// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters -- the caller says what the route returns
const dataOf = <T>(body: { data?: unknown }) => body.data as T;
/** What a tool result says, without the wrapper the model reads it in. */
const unwrap = (result: string | undefined): Record<string, unknown> =>
  JSON.parse(
    /<tool_result[^>]*>\n([\s\S]*)\n<\/tool_result>/.exec(result ?? '')?.[1] ?? 'null'
  ) as Record<string, unknown>;

const PROPOSE_TOOLS = [
  'propose_order_status',
  'propose_log_note',
  'propose_appointment_confirmation',
  'propose_appointment_decline',
];

describe('actions the assistant proposes', () => {
  let testApp: TestApp;
  let owner: ApiCaller;
  let desk: ApiCaller;
  let ids: { customer: string; vehicle: string; order: string };
  let foreignOrder: string;
  let appointmentId: string;

  const scripted = (answer: string, toolCalls: { name: string; input: unknown }[]) => {
    testApp.chatModel.turns = [{ answer, toolCalls }];
  };
  const ask = (caller: ApiCaller = owner, message = 'Pasá la orden a en trabajo') =>
    caller('POST', '/api/assistant/conversations', { message });
  const assistantMessage = (body: { data?: unknown }) =>
    dataOf<Started>(body).messages.find((message) => message.role === 'assistant');
  const orderStatus = async (id = ids.order) =>
    ((await owner('GET', `/api/service-orders/${id}`)).body.data as { status: string }).status;
  const logNotes = async (id = ids.order) =>
    (await owner('GET', `/api/service-orders/${id}/log-notes`)).body.data as unknown[];
  const resultOf = (index = 0) => unwrap(testApp.chatModel.toolResults[index]);

  /** Opens a conversation whose answer proposes a status change, and returns the action. */
  const proposeStatus = async (caller: ApiCaller = owner) => {
    scripted('Te lo propongo.', [
      { name: 'propose_order_status', input: { orderId: ids.order, status: 'in_progress' } },
    ]);
    const { body } = await ask(caller);
    const message = assistantMessage(body);
    const action = message?.actions[0];
    if (!action) {
      throw new Error('the answer carried no proposal');
    }
    return {
      conversationId: dataOf<Started>(body).conversation.id,
      messageId: message.id,
      action,
    };
  };
  const patchAction = (
    caller: ApiCaller,
    target: { conversationId: string; messageId: string; actionId: string },
    body: unknown
  ) =>
    caller(
      'PATCH',
      `/api/assistant/conversations/${target.conversationId}/messages/${target.messageId}/actions/${target.actionId}`,
      body
    );

  /** A customer asks for a visit through the portal; returns the request's id. */
  const requestVisit = async (
    app: TestApp,
    caller: ApiCaller,
    customerId: string,
    vehicleId: string
  ) => {
    const link = await caller('POST', `/api/customers/${customerId}/portal-link`);
    const linkToken = (link.body.data as { url: string }).url
      .split('/portal/link/')[1]
      ?.split('?')[0];
    const session = await app.app.request('/api/portal/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: linkToken }),
    });
    const token = ((await session.json()) as { data: { accessToken: string } }).data.accessToken;
    const response = await app.app.request('/api/portal/appointments', {
      method: 'POST',
      headers: { 'X-Portal-Token': token, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        vehicleId,
        preferredDate: '2026-10-20',
        preferredSlot: 'morning',
        reason: 'Ruido en la suspensión',
      }),
    });
    return idOf((await response.json()) as { data?: unknown });
  };

  const seedShop = async (app: TestApp, caller: ApiCaller, email: string, plate: string) => {
    const customer = await caller('POST', '/api/customers', {
      name: 'Ana Pérez',
      email: 'ana@example.com',
    });
    const vehicle = await app.registerVehicleAs(email, {
      customerId: idOf(customer.body),
      make: 'Toyota',
      model: 'Corolla',
      plate,
    });
    const order = await caller('POST', '/api/service-orders', {
      vehicleId: idOf(vehicle.body),
      odometerIn: 1000,
      complaint: 'Ruido al frenar',
    });
    return { customer: idOf(customer.body), vehicle: idOf(vehicle.body), order: idOf(order.body) };
  };

  beforeEach(async () => {
    // 09:00 in Buenos Aires, the shop's timezone.
    testApp = await createTestApp({ now: () => new Date('2026-10-15T12:00:00Z') });
    owner = await testApp.signInAs('owner@shop-1.test');
    desk = await testApp.signInAs('desk@shop-1.test');
    const otherShop = await testApp.signInAs('owner@shop-2.test');
    ids = await seedShop(testApp, owner, 'owner@shop-1.test', 'AB123CD');
    foreignOrder = (await seedShop(testApp, otherShop, 'owner@shop-2.test', 'ZZ999ZZ')).order;
    appointmentId = await requestVisit(testApp, owner, ids.customer, ids.vehicle);
    await owner('PUT', '/api/assistant/settings', { apiKey: 'sk-ant-api03-secretAbCd' });
  });

  describe('proposing', () => {
    it('keeps one pending proposal with the answer and changes nothing on the order', async () => {
      scripted('Te propongo pasarla a En trabajo; confirmalo con el botón.', [
        { name: 'propose_order_status', input: { orderId: ids.order, status: 'in_progress' } },
      ]);

      const { status, body } = await ask();

      expect(status).toBe(201);
      const message = assistantMessage(body);
      expect(message?.content).toBe('Te propongo pasarla a En trabajo; confirmalo con el botón.');
      expect(message?.actions).toEqual([
        {
          id: expect.any(String) as string,
          kind: 'order_status',
          status: 'pending',
          summary: 'Pasar la orden #1 a En trabajo',
          detail:
            'Se le avisa por mail al cliente si el taller tiene activo el aviso de ese estado.',
          target: { orderId: ids.order, orderNumber: 1 },
          payload: { status: 'in_progress' },
          error: null,
        },
      ]);
      expect(message?.actions[0]?.id).not.toBe('');
      expect(resultOf()).toMatchObject({ status: 'proposal_ready' });
      // Reading only: the order did not move, and nobody was told.
      expect(await orderStatus()).toBe('received');
      const history = await owner('GET', `/api/service-orders/${ids.order}/status-history`);
      expect(dataOf<unknown[]>(history.body)).toHaveLength(1);
      expect(testApp.mailer.sent).toHaveLength(0);
    });

    it('says nothing of an email when none can go out', async () => {
      await owner('PUT', `/api/service-orders/${ids.order}`, { notifyCustomer: false });
      scripted('Listo.', [
        { name: 'propose_order_status', input: { orderId: ids.order, status: 'in_progress' } },
      ]);

      const { body } = await ask();

      expect(assistantMessage(body)?.actions[0]?.detail).toBeNull();
    });

    it('returns the proposals again when the conversation is read, and none for plain answers', async () => {
      const { conversationId } = await proposeStatus();

      const read = await owner('GET', `/api/assistant/conversations/${conversationId}`);

      const messages = dataOf<{ messages: MessageDto[] }>(read.body).messages;
      expect(messages.map((message) => message.actions.length)).toEqual([0, 1]);
      expect(messages[1]?.actions[0]).toMatchObject({ kind: 'order_status', status: 'pending' });
    });

    it('keeps only the proposals of the turn they were made in', async () => {
      const { conversationId } = await proposeStatus();
      testApp.chatModel.turns = [{ answer: 'Nada más.' }];

      const { body } = await owner(
        'POST',
        `/api/assistant/conversations/${conversationId}/messages`,
        {
          message: 'Gracias',
        }
      );

      expect(dataOf<{ messages: MessageDto[] }>(body).messages.map((m) => m.actions)).toEqual([
        [],
        [],
      ]);
    });

    it.each([
      ['a change the order cannot make', { orderId: '', status: 'delivered' }],
      ['a made-up status', { orderId: '', status: 'exploded' }],
    ])('registers nothing and tells the model why for %s', async (_name, input) => {
      scripted('No se puede.', [
        { name: 'propose_order_status', input: { ...input, orderId: ids.order } },
      ]);

      const { body } = await ask();

      expect(assistantMessage(body)?.actions).toEqual([]);
      expect(resultOf()).toHaveProperty('error');
      expect(await orderStatus()).toBe('received');
    });

    it('explains which moves the order does allow when the one asked is not allowed', async () => {
      scripted('No se puede.', [
        { name: 'propose_order_status', input: { orderId: ids.order, status: 'delivered' } },
      ]);

      await ask();

      expect(String(resultOf()['error'])).toContain('in_progress');
    });

    it("registers nothing for another shop's order, as if it did not exist", async () => {
      scripted('Nada.', [
        { name: 'propose_order_status', input: { orderId: foreignOrder, status: 'in_progress' } },
        { name: 'propose_log_note', input: { orderId: foreignOrder, text: 'Intruso' } },
      ]);

      const { body } = await ask();

      expect(assistantMessage(body)?.actions).toEqual([]);
      expect(resultOf(0)).toEqual({ error: 'No order matches that in this shop.' });
      expect(resultOf(1)).toEqual({ error: 'No order matches that in this shop.' });
      expect(JSON.stringify(testApp.chatModel.toolResults)).not.toContain('ZZ999');
    });

    it('registers every proposal of a turn, once each, and no more than a handful', async () => {
      scripted('Varias cosas.', [
        { name: 'propose_order_status', input: { orderId: ids.order, status: 'in_progress' } },
        { name: 'propose_order_status', input: { orderId: ids.order, status: 'in_progress' } },
        { name: 'propose_log_note', input: { orderId: ids.order, text: 'Uno' } },
        { name: 'propose_log_note', input: { orderId: ids.order, text: 'Dos' } },
        { name: 'propose_log_note', input: { orderId: ids.order, text: 'Tres' } },
        { name: 'propose_log_note', input: { orderId: ids.order, text: 'Cuatro' } },
        { name: 'propose_log_note', input: { orderId: ids.order, text: 'Cinco' } },
      ]);

      const { body } = await ask();

      expect(assistantMessage(body)?.actions.map((action) => action.payload)).toEqual([
        { status: 'in_progress' },
        { text: 'Uno' },
        { text: 'Dos' },
        { text: 'Tres' },
        { text: 'Cuatro' },
      ]);
      expect(resultOf(6)).toHaveProperty('error');
    });

    it('lets the answer link the order a proposal is about', async () => {
      testApp.chatModel.turns = [
        {
          answer: 'Te lo propongo.',
          toolCalls: [
            { name: 'propose_order_status', input: { orderId: ids.order, status: 'in_progress' } },
          ],
          links: [{ kind: 'order', id: ids.order, label: 'Orden #1' }],
        },
      ];

      const { body } = await ask();

      expect((assistantMessage(body) as unknown as { links: unknown[] }).links).toEqual([
        { kind: 'order', id: ids.order, label: 'Orden #1' },
      ]);
    });
  });

  describe('log notes', () => {
    it('proposes the note, trimmed, and writes nothing to the log', async () => {
      scripted('Te lo anoto si confirmás.', [
        { name: 'propose_log_note', input: { orderId: ids.order, text: '  Llamó el cliente  ' } },
      ]);

      const { body } = await ask();

      expect(assistantMessage(body)?.actions).toEqual([
        {
          id: expect.any(String) as string,
          kind: 'log_note',
          status: 'pending',
          summary: 'Anotar en la bitácora de la orden #1',
          detail: 'Queda firmada con tu nombre.',
          target: { orderId: ids.order, orderNumber: 1 },
          payload: { text: 'Llamó el cliente' },
          error: null,
        },
      ]);
      expect(await logNotes()).toHaveLength(0);
    });

    it('refuses a note that does not fit, an empty one and one for a closed order', async () => {
      await owner('POST', `/api/service-orders/${ids.order}/status`, { status: 'cancelled' });
      const open = await seedShop(testApp, owner, 'owner@shop-1.test', 'CD456EF');
      scripted('No.', [
        { name: 'propose_log_note', input: { orderId: open.order, text: 'a'.repeat(2001) } },
        { name: 'propose_log_note', input: { orderId: open.order, text: '   ' } },
        { name: 'propose_log_note', input: { orderId: ids.order, text: 'Tarde' } },
        { name: 'propose_log_note', input: { orderId: open.order, text: 'a'.repeat(2000) } },
      ]);

      const { body } = await ask();

      expect(String(resultOf(0)['error'])).toContain('2000');
      expect(resultOf(1)).toHaveProperty('error');
      expect(resultOf(2)).toHaveProperty('error');
      expect(resultOf(3)).toMatchObject({ status: 'proposal_ready' });
      expect(assistantMessage(body)?.actions).toHaveLength(1);
    });
  });

  describe('appointments', () => {
    it('proposes confirming a pending request at a time and sends nothing', async () => {
      scripted('Te propongo confirmarlo el martes.', [
        {
          name: 'propose_appointment_confirmation',
          input: {
            appointmentId,
            scheduledAt: '2026-10-20T13:00:00.000Z',
            message: 'Los esperamos',
          },
        },
      ]);
      testApp.mailer.sent.length = 0;

      const { body } = await ask();

      const [action] = assistantMessage(body)?.actions ?? [];
      expect(action).toMatchObject({
        kind: 'appointment_confirmation',
        status: 'pending',
        target: { appointmentId },
        payload: { scheduledAt: '2026-10-20T13:00:00.000Z', message: 'Los esperamos' },
        detail: 'Se le avisa por mail al cliente.',
      });
      // 10:00 in Buenos Aires, said in the shop's own clock.
      expect(action?.summary).toContain('Ana Pérez');
      expect(action?.summary).toContain('Toyota Corolla AB123CD');
      expect(action?.summary).toContain('10:00');
      const pending = await owner('GET', '/api/appointments?view=pending');
      expect((pending.body.data as { data: { id: string; status: string }[] }).data).toMatchObject([
        { id: appointmentId, status: 'requested' },
      ]);
      expect(testApp.mailer.sent).toHaveLength(0);
    });

    it('proposes declining it, with or without a message', async () => {
      scripted('Te propongo rechazarlo.', [
        { name: 'propose_appointment_decline', input: { appointmentId, message: null } },
        {
          name: 'propose_appointment_decline',
          input: { appointmentId, message: 'Esa semana no hay lugar' },
        },
      ]);

      const { body } = await ask();

      const actions = assistantMessage(body)?.actions ?? [];
      expect(actions.map((action) => action.kind)).toEqual([
        'appointment_decline',
        'appointment_decline',
      ]);
      expect(actions[0]?.payload).toEqual({ message: null });
      expect(actions[1]?.payload).toEqual({ message: 'Esa semana no hay lugar' });
      expect(actions[0]?.summary).toContain('Ana Pérez');
      expect(testApp.mailer.sent).toHaveLength(0);
    });

    it('refuses a time that passed, a time without offset, a long message and an unknown request', async () => {
      scripted('No.', [
        {
          name: 'propose_appointment_confirmation',
          input: { appointmentId, scheduledAt: '2026-10-14T13:00:00.000Z', message: null },
        },
        {
          name: 'propose_appointment_confirmation',
          input: { appointmentId, scheduledAt: 'mañana a la mañana', message: null },
        },
        {
          name: 'propose_appointment_confirmation',
          input: { appointmentId, scheduledAt: '2026-10-20T10:00:00', message: null },
        },
        {
          name: 'propose_appointment_confirmation',
          input: {
            appointmentId,
            scheduledAt: '2026-10-20T13:00:00.000Z',
            message: 'a'.repeat(501),
          },
        },
        {
          name: 'propose_appointment_decline',
          input: { appointmentId: 'inventado', message: null },
        },
      ]);

      const { body } = await ask();

      expect(assistantMessage(body)?.actions).toEqual([]);
      for (let index = 0; index < 5; index++) {
        expect(resultOf(index), String(index)).toHaveProperty('error');
      }
    });

    it('refuses a request that is not pending any more', async () => {
      await owner('POST', `/api/appointments/${appointmentId}/decline`, { message: null });
      scripted('No.', [
        {
          name: 'propose_appointment_confirmation',
          input: { appointmentId, scheduledAt: '2026-10-20T13:00:00.000Z', message: null },
        },
        { name: 'propose_appointment_decline', input: { appointmentId, message: null } },
      ]);

      const { body } = await ask();

      expect(assistantMessage(body)?.actions).toEqual([]);
      expect(resultOf(0)).toHaveProperty('error');
      expect(resultOf(1)).toHaveProperty('error');
    });

    it("refuses another shop's request", async () => {
      const otherShop = await testApp.signInAs('owner@shop-2.test');
      const foreign = await seedShop(testApp, otherShop, 'owner@shop-2.test', 'EE111EE');
      const foreignRequest = await requestVisit(
        testApp,
        otherShop,
        foreign.customer,
        foreign.vehicle
      );
      scripted('No.', [
        {
          name: 'propose_appointment_decline',
          input: { appointmentId: foreignRequest, message: null },
        },
      ]);

      const { body } = await ask();

      expect(assistantMessage(body)?.actions).toEqual([]);
      expect(resultOf(0)).toHaveProperty('error');
    });
  });

  describe('who is offered what', () => {
    const toolsOf = (app: TestApp) => app.chatModel.requests[0]?.tools.map((tool) => tool.name);

    it.each([
      ['owner', 'owner@shop-1.test'],
      ['front desk', 'desk@shop-1.test'],
    ])('offers the four proposal tools to %s', async (_role, email) => {
      const caller = await testApp.signInAs(email);

      await ask(caller);

      expect(toolsOf(testApp)).toEqual(expect.arrayContaining(PROPOSE_TOOLS));
    });

    it('lets front desk propose, as it can run every one of them', async () => {
      scripted('Listo.', [
        { name: 'propose_order_status', input: { orderId: ids.order, status: 'in_progress' } },
        { name: 'propose_log_note', input: { orderId: ids.order, text: 'Nota' } },
      ]);

      const { body } = await ask(desk);

      expect(assistantMessage(body)?.actions.map((action) => action.kind)).toEqual([
        'order_status',
        'log_note',
      ]);
    });

    it('offers no appointment proposals when the plan has no portal', async () => {
      const app = await createTestApp({
        modules: ['workshop', 'maintenance'] satisfies PlanModule[],
      });
      const caller = await app.signInAs('owner@shop-1.test');
      await caller('PUT', '/api/assistant/settings', { apiKey: 'sk-ant-api03-secretAbCd' });
      app.chatModel.turns = [
        {
          answer: 'No.',
          toolCalls: [
            { name: 'propose_appointment_decline', input: { appointmentId: 'x', message: null } },
          ],
        },
      ];

      const { status } = await ask(caller);

      // The model asked for a tool this plan does not offer: as unknown as a made-up one.
      expect(status).toBe(502);
      expect(toolsOf(app)).toEqual(
        expect.arrayContaining(['propose_order_status', 'propose_log_note'])
      );
      expect(toolsOf(app)).not.toContain('propose_appointment_confirmation');
      expect(toolsOf(app)).not.toContain('propose_appointment_decline');
    });

    it('describes the proposal tools in the strict shape the providers accept', async () => {
      await ask();

      const tools = (testApp.chatModel.requests[0]?.tools ?? []).filter((tool) =>
        PROPOSE_TOOLS.includes(tool.name)
      );
      expect(tools).toHaveLength(4);
      for (const tool of tools) {
        const schema = tool.input_schema as unknown as {
          additionalProperties: boolean;
          properties: Record<string, unknown>;
          required: string[];
        };
        expect(schema.additionalProperties, tool.name).toBe(false);
        expect([...schema.required].sort(), tool.name).toEqual(
          Object.keys(schema.properties).sort()
        );
      }
    });

    it('tells the model it may propose but never do, and must say what it proposes', async () => {
      await ask();

      const system = testApp.chatModel.requests[0]?.system ?? '';
      expect(system).toContain('propose_order_status');
      expect(system).toContain('confirms');
      expect(system).not.toContain('you cannot change anything');
    });

    it('runs nothing even when the model calls a tool that would write', async () => {
      testApp.chatModel.turns = [{ answer: 'Hecho.' }];
      await ask();
      const request = testApp.chatModel.requests[0];

      await expect(
        request?.runTool('change_order_status', { orderId: ids.order, status: 'finished' })
      ).rejects.toThrow('Unknown tool');
      await expect(
        request?.runTool('add_log_note', { orderId: ids.order, text: 'x' })
      ).rejects.toThrow('Unknown tool');
      expect(await orderStatus()).toBe('received');
      expect(await logNotes()).toHaveLength(0);
    });
  });

  describe('recording what the person did', () => {
    it('is a 404 for front desk on a conversation the owner started', async () => {
      const { conversationId, messageId, action } = await proposeStatus(owner);

      const { status } = await patchAction(
        desk,
        { conversationId, messageId, actionId: action.id },
        { status: 'done' }
      );

      expect(status).toBe(404);
    });

    it('answers the updated action to whoever started the conversation', async () => {
      const { conversationId, messageId, action } = await proposeStatus(desk);

      const { status, body } = await patchAction(
        desk,
        { conversationId, messageId, actionId: action.id },
        { status: 'done' }
      );

      expect(status).toBe(200);
      expect(body.data).toEqual({ ...action, status: 'done', error: null });
      const read = await desk('GET', `/api/assistant/conversations/${conversationId}`);
      expect(dataOf<{ messages: MessageDto[] }>(read.body).messages[1]?.actions[0]?.status).toBe(
        'done'
      );
    });

    it('records nothing but the outcome: the order does not move', async () => {
      const { conversationId, messageId, action } = await proposeStatus();

      await patchAction(
        owner,
        { conversationId, messageId, actionId: action.id },
        { status: 'done' }
      );

      expect(await orderStatus()).toBe('received');
      expect(await logNotes()).toHaveLength(0);
    });

    it('keeps the error of a failed one and the dismissal of another', async () => {
      scripted('Dos.', [
        { name: 'propose_order_status', input: { orderId: ids.order, status: 'in_progress' } },
        { name: 'propose_log_note', input: { orderId: ids.order, text: 'Nota' } },
      ]);
      const started = dataOf<Started>((await ask()).body);
      const message = started.messages[1];
      const [first, second] = message?.actions ?? [];
      const target = { conversationId: started.conversation.id, messageId: message?.id ?? '' };

      const failed = await patchAction(
        owner,
        { ...target, actionId: first?.id ?? '' },
        { status: 'failed', error: 'La orden ya estaba cancelada.' }
      );
      const dismissed = await patchAction(
        owner,
        { ...target, actionId: second?.id ?? '' },
        { status: 'dismissed' }
      );

      expect(failed.body.data).toMatchObject({
        status: 'failed',
        error: 'La orden ya estaba cancelada.',
      });
      expect(dismissed.body.data).toMatchObject({ status: 'dismissed', error: null });
      const read = await owner('GET', `/api/assistant/conversations/${target.conversationId}`);
      expect(
        dataOf<{ messages: MessageDto[] }>(read.body).messages[1]?.actions.map((a) => a.status)
      ).toEqual(['failed', 'dismissed']);
    });

    it('is a 404 for the owner of the same shop or another shop, and nothing changes', async () => {
      const { conversationId, messageId, action } = await proposeStatus(desk);
      const foreign = await testApp.signInAs('owner@shop-2.test');

      const asOwner = await patchAction(
        owner,
        { conversationId, messageId, actionId: action.id },
        { status: 'done' }
      );
      const asForeign = await patchAction(
        foreign,
        { conversationId, messageId, actionId: action.id },
        { status: 'done' }
      );

      expect([asOwner.status, asForeign.status]).toEqual([404, 404]);
      expect(asOwner.body.error?.code).toBe('NOT_FOUND');
      const read = await desk('GET', `/api/assistant/conversations/${conversationId}`);
      expect(dataOf<{ messages: MessageDto[] }>(read.body).messages[1]?.actions[0]?.status).toBe(
        'pending'
      );
    });

    it('is a 404 for a message or an action that does not exist', async () => {
      const { conversationId, messageId, action } = await proposeStatus();
      const userMessage = dataOf<{ messages: MessageDto[] }>(
        (await owner('GET', `/api/assistant/conversations/${conversationId}`)).body
      ).messages[0];

      const noMessage = await patchAction(
        owner,
        { conversationId, messageId: 'nope', actionId: action.id },
        { status: 'done' }
      );
      const noAction = await patchAction(
        owner,
        { conversationId, messageId, actionId: 'nope' },
        { status: 'done' }
      );
      const typed = await patchAction(
        owner,
        { conversationId, messageId: userMessage?.id ?? '', actionId: action.id },
        { status: 'done' }
      );

      expect([noMessage.status, noAction.status, typed.status]).toEqual([404, 404, 404]);
    });

    it('is a 409 ACTION_NOT_PENDING once it was answered', async () => {
      const { conversationId, messageId, action } = await proposeStatus();
      const target = { conversationId, messageId, actionId: action.id };
      await patchAction(owner, target, { status: 'done' });

      const again = await patchAction(owner, target, { status: 'dismissed' });

      expect(again.status).toBe(409);
      expect(again.body.error?.code).toBe('ACTION_NOT_PENDING');
      const read = await owner('GET', `/api/assistant/conversations/${conversationId}`);
      expect(dataOf<{ messages: MessageDto[] }>(read.body).messages[1]?.actions[0]?.status).toBe(
        'done'
      );
    });

    it.each([
      ['a status that is not an outcome', { status: 'pending' }],
      ['an unknown status', { status: 'running' }],
      ['no status', {}],
      ['an error over 300 characters', { status: 'failed', error: 'e'.repeat(301) }],
    ])('is a 400 for %s, and the proposal stays pending', async (_name, payload) => {
      const { conversationId, messageId, action } = await proposeStatus();

      const { status, body } = await patchAction(
        owner,
        { conversationId, messageId, actionId: action.id },
        payload
      );

      expect(status).toBe(400);
      expect(body.error?.code).toBe('VALIDATION_ERROR');
      const read = await owner('GET', `/api/assistant/conversations/${conversationId}`);
      expect(dataOf<{ messages: MessageDto[] }>(read.body).messages[1]?.actions[0]?.status).toBe(
        'pending'
      );
    });

    it('needs a signed-in staff member', async () => {
      const { conversationId, messageId, action } = await proposeStatus();

      const response = await testApp.app.request(
        `/api/assistant/conversations/${conversationId}/messages/${messageId}/actions/${action.id}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'done' }),
        }
      );

      expect(response.status).toBe(401);
    });

    it('drops a stored action that is not valid instead of showing it', async () => {
      const { conversationId, messageId } = await proposeStatus();
      const stored = testApp.assistantConversationRepository.messages.find(
        (m) => m.id === messageId
      );
      if (!stored) throw new Error('no message stored');
      (stored as { actions: unknown }).actions = [
        ...stored.actions,
        {
          id: 'x',
          kind: 'drop_database',
          status: 'pending',
          summary: 'x',
          detail: null,
          target: {},
          payload: {},
          error: null,
        },
      ];

      const read = await owner('GET', `/api/assistant/conversations/${conversationId}`);

      expect(dataOf<{ messages: MessageDto[] }>(read.body).messages[1]?.actions).toHaveLength(1);
    });
  });
});
