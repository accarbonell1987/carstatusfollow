// @vitest-environment jsdom
import { ServiceError } from '@core/core/errors';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { NOT_CONFIGURED_MESSAGE } from './assistant-chat';
import { useAssistantChat } from './use-assistant-chat';

import { inAct, renderHook } from '@/test-utils/render-hook';
import type { AssistantAction, AssistantMessage } from '@/types/entities';

const { toast, assistant, serviceOrders, appointments } = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn() },
  assistant: {
    listConversations: vi.fn(),
    startConversation: vi.fn(),
    getConversation: vi.fn(),
    sendMessage: vi.fn(),
    deleteConversation: vi.fn(),
    updateAction: vi.fn(),
  },
  serviceOrders: { changeStatus: vi.fn(), addLogNote: vi.fn() },
  appointments: { confirm: vi.fn(), decline: vi.fn() },
}));

vi.mock('sonner', () => ({ toast }));
vi.mock('@/hooks/use-domain-services', () => ({
  useDomainServices: () => ({ assistant, serviceOrders, appointments }),
}));

const message = (
  id: string,
  role: AssistantMessage['role'],
  content: string
): AssistantMessage => ({
  id,
  role,
  content,
  links: [],
  actions: [],
  createdAt: '2026-10-28T12:00:00.000Z',
});
const conversation = {
  id: 'c-1',
  title: 'Turnos de mañana',
  updatedAt: '2026-10-28T12:00:00.000Z',
};

beforeEach(() => {
  vi.clearAllMocks();
  assistant.listConversations.mockResolvedValue([conversation]);
  assistant.startConversation.mockResolvedValue({
    conversation,
    messages: [message('m-1', 'user', 'Hola'), message('m-2', 'assistant', 'Buenas')],
  });
  assistant.getConversation.mockResolvedValue({
    conversation,
    messages: [message('m-1', 'user', 'Hola'), message('m-2', 'assistant', 'Buenas')],
  });
  assistant.sendMessage.mockResolvedValue({
    messages: [message('m-3', 'user', 'Y mañana?'), message('m-4', 'assistant', 'Dos turnos')],
  });
  assistant.deleteConversation.mockResolvedValue(undefined);
});

describe('useAssistantChat', () => {
  it('lists the past conversations once the panel opens, and not before', async () => {
    const hook = await renderHook(useAssistantChat, { isOpen: false });
    expect(assistant.listConversations).not.toHaveBeenCalled();

    await hook.rerender({ isOpen: true });

    expect(hook.result.conversations).toEqual([conversation]);
  });

  it('shows the question at once with a thinking state, then the answer', async () => {
    let answer: (value: unknown) => void = () => undefined;
    assistant.startConversation.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const hook = await renderHook(useAssistantChat, { isOpen: true });
    await inAct(() => {
      hook.result.setDraft('Hola');
    });

    await inAct(() => {
      void hook.result.send();
    });

    expect(hook.result.isThinking).toBe(true);
    expect(hook.result.messages.map((item) => item.content)).toEqual(['Hola']);
    expect(hook.result.draft).toBe('');

    await inAct(() => {
      answer({
        conversation,
        messages: [message('m-1', 'user', 'Hola'), message('m-2', 'assistant', 'Buenas')],
      });
    });

    expect(hook.result.isThinking).toBe(false);
    expect(hook.result.messages.map((item) => item.id)).toEqual(['m-1', 'm-2']);
    expect(hook.result.conversations[0]?.id).toBe('c-1');
  });

  it('keeps asking in the same conversation after the first answer', async () => {
    const hook = await renderHook(useAssistantChat, { isOpen: true });
    await inAct(() => {
      hook.result.setDraft('Hola');
    });
    await inAct(() => hook.result.send());
    await inAct(() => {
      hook.result.setDraft('Y mañana?');
    });

    await inAct(() => hook.result.send());

    expect(assistant.sendMessage).toHaveBeenCalledWith('c-1', 'Y mañana?');
    expect(hook.result.messages.map((item) => item.id)).toEqual(['m-1', 'm-2', 'm-3', 'm-4']);
  });

  it('sends an example question as is', async () => {
    const hook = await renderHook(useAssistantChat, { isOpen: true });

    await inAct(() => hook.result.send('¿Qué turnos hay mañana?'));

    expect(assistant.startConversation).toHaveBeenCalledWith('¿Qué turnos hay mañana?');
  });

  it('on failure drops the pending question, gives the text back and tells why', async () => {
    assistant.startConversation.mockRejectedValue(new Error('boom'));
    const hook = await renderHook(useAssistantChat, { isOpen: true });
    await inAct(() => {
      hook.result.setDraft('Hola');
    });

    await inAct(() => hook.result.send());

    expect(hook.result.messages).toEqual([]);
    expect(hook.result.draft).toBe('Hola');
    expect(toast.error).toHaveBeenCalledWith('Algo salió mal. Probá de nuevo en un momento.');
  });

  it('explains that the owner has to turn the assistant on', async () => {
    assistant.startConversation.mockRejectedValue(
      new ServiceError('Conflict', 409, 'ERR_BAD_REQUEST', '/assistant', {
        response: { status: 409, data: { error: { code: 'AI_NOT_CONFIGURED' } } },
      })
    );
    const hook = await renderHook(useAssistantChat, { isOpen: true });

    await inAct(() => hook.result.send('Hola'));

    expect(hook.result.notice).toBe(NOT_CONFIGURED_MESSAGE);
    expect(toast.error).not.toHaveBeenCalled();
  });

  it('ignores an empty or too long question', async () => {
    const hook = await renderHook(useAssistantChat, { isOpen: true });

    await inAct(() => hook.result.send('   '));
    await inAct(() => hook.result.send('a'.repeat(2001)));

    expect(assistant.startConversation).not.toHaveBeenCalled();
  });

  it('opens a past conversation and starts a new one', async () => {
    const hook = await renderHook(useAssistantChat, { isOpen: true });

    await inAct(() => hook.result.open('c-1'));
    expect(hook.result.messages).toHaveLength(2);
    expect(hook.result.currentId).toBe('c-1');

    await inAct(() => {
      hook.result.startNew();
    });
    expect(hook.result.messages).toEqual([]);
    expect(hook.result.currentId).toBeNull();
  });

  it('deletes only after the person confirms, and leaves the open chat if it was that one', async () => {
    const hook = await renderHook(useAssistantChat, { isOpen: true });
    await inAct(() => hook.result.open('c-1'));

    await inAct(() => {
      hook.result.askDelete(conversation);
    });
    expect(assistant.deleteConversation).not.toHaveBeenCalled();
    expect(hook.result.pendingDelete).toEqual(conversation);

    await inAct(() => hook.result.confirmDelete());

    expect(assistant.deleteConversation).toHaveBeenCalledWith('c-1');
    expect(hook.result.conversations).toEqual([]);
    expect(hook.result.currentId).toBeNull();
    expect(hook.result.pendingDelete).toBeNull();
  });

  it('keeps the conversation when it cannot be deleted', async () => {
    assistant.deleteConversation.mockRejectedValue(new Error('boom'));
    const hook = await renderHook(useAssistantChat, { isOpen: true });
    await inAct(() => {
      hook.result.askDelete(conversation);
    });

    await inAct(() => hook.result.confirmDelete());

    expect(hook.result.conversations).toEqual([conversation]);
    expect(toast.error).toHaveBeenCalled();
  });
});

describe('useAssistantChat: proposed actions', () => {
  const proposal = (overrides: Partial<AssistantAction> = {}): AssistantAction => ({
    id: 'a-1',
    kind: 'order_status',
    status: 'pending',
    summary: 'Pasar la orden #8 a En trabajo',
    detail: null,
    target: { orderId: 'o-8', orderNumber: 8 },
    payload: { status: 'in_progress' },
    error: null,
    ...overrides,
  });

  async function openWithProposal(action = proposal()) {
    assistant.getConversation.mockResolvedValue({
      conversation,
      messages: [
        message('m-1', 'user', 'Pasá la 8 a en trabajo'),
        { ...message('m-2', 'assistant', 'Te propongo esto.'), actions: [action] },
      ],
    });
    const hook = await renderHook(useAssistantChat, { isOpen: true });
    await inAct(() => hook.result.open('c-1'));
    return hook;
  }
  const actionOf = (hook: { result: { messages: AssistantMessage[] } }) =>
    hook.result.messages[1]?.actions[0];

  beforeEach(() => {
    serviceOrders.changeStatus.mockResolvedValue({});
    serviceOrders.addLogNote.mockResolvedValue({});
    appointments.confirm.mockResolvedValue({});
    appointments.decline.mockResolvedValue({});
    assistant.updateAction.mockImplementation(
      (
        _c: string,
        _m: string,
        _a: string,
        update: { status: AssistantAction['status']; error?: string }
      ) => Promise.resolve(proposal({ status: update.status, error: update.error ?? null }))
    );
  });

  it('runs nothing just because the assistant proposed it', async () => {
    await openWithProposal();

    expect(serviceOrders.changeStatus).not.toHaveBeenCalled();
    expect(assistant.updateAction).not.toHaveBeenCalled();
  });

  it('confirms through the order service, records it as done and says so', async () => {
    const hook = await openWithProposal();

    await inAct(() => hook.result.confirmAction('m-2', proposal()));

    expect(serviceOrders.changeStatus).toHaveBeenCalledWith('o-8', 'in_progress');
    expect(assistant.updateAction).toHaveBeenCalledWith('c-1', 'm-2', 'a-1', { status: 'done' });
    expect(actionOf(hook)?.status).toBe('done');
    expect(toast.success).toHaveBeenCalledWith('Listo: Pasar la orden #8 a En trabajo');
    expect(hook.result.busyActionId).toBeNull();
  });

  it('is busy while the endpoint runs, and ignores a second tap', async () => {
    let finish: (value: unknown) => void = () => undefined;
    serviceOrders.changeStatus.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const hook = await openWithProposal();

    await inAct(() => {
      void hook.result.confirmAction('m-2', proposal());
    });
    expect(hook.result.busyActionId).toBe('a-1');
    await inAct(() => hook.result.confirmAction('m-2', proposal()));
    expect(serviceOrders.changeStatus).toHaveBeenCalledTimes(1);

    await inAct(() => {
      finish({});
    });
    expect(hook.result.busyActionId).toBeNull();
  });

  it('keeps the refusal of the endpoint on the card as failed, with its message', async () => {
    serviceOrders.changeStatus.mockRejectedValue(new Error('refused'));
    const hook = await openWithProposal();

    await inAct(() => hook.result.confirmAction('m-2', proposal()));

    expect(assistant.updateAction).toHaveBeenCalledWith('c-1', 'm-2', 'a-1', {
      status: 'failed',
      error: 'Algo salió mal. Probá de nuevo en un momento.',
    });
    expect(actionOf(hook)?.status).toBe('failed');
    expect(toast.error).toHaveBeenCalledWith('Algo salió mal. Probá de nuevo en un momento.');
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('shows the action as done even if recording it failed, so it cannot run twice', async () => {
    assistant.updateAction.mockRejectedValue(new Error('boom'));
    const hook = await openWithProposal();

    await inAct(() => hook.result.confirmAction('m-2', proposal()));

    expect(serviceOrders.changeStatus).toHaveBeenCalledTimes(1);
    expect(actionOf(hook)?.status).toBe('done');
    expect(toast.error).toHaveBeenCalled();
  });

  it('dismisses without running anything', async () => {
    const hook = await openWithProposal();

    await inAct(() => hook.result.dismissAction('m-2', proposal()));

    expect(assistant.updateAction).toHaveBeenCalledWith('c-1', 'm-2', 'a-1', {
      status: 'dismissed',
    });
    expect(serviceOrders.changeStatus).not.toHaveBeenCalled();
    expect(actionOf(hook)?.status).toBe('dismissed');
  });

  it('keeps the card pending when dismissing could not be recorded', async () => {
    assistant.updateAction.mockRejectedValue(new Error('boom'));
    const hook = await openWithProposal();

    await inAct(() => hook.result.dismissAction('m-2', proposal()));

    expect(actionOf(hook)?.status).toBe('pending');
    expect(toast.error).toHaveBeenCalled();
  });

  it('does not act on a card that is no longer pending', async () => {
    const hook = await openWithProposal(proposal({ status: 'done' }));

    await inAct(() => hook.result.confirmAction('m-2', proposal({ status: 'done' })));
    await inAct(() => hook.result.dismissAction('m-2', proposal({ status: 'done' })));

    expect(serviceOrders.changeStatus).not.toHaveBeenCalled();
    expect(assistant.updateAction).not.toHaveBeenCalled();
  });

  it('runs a log note and an appointment answer through their own services', async () => {
    const hook = await openWithProposal();

    await inAct(() =>
      hook.result.confirmAction(
        'm-2',
        proposal({ kind: 'log_note', payload: { text: 'Llamó el cliente.' } })
      )
    );
    await inAct(() =>
      hook.result.confirmAction(
        'm-2',
        proposal({
          id: 'a-2',
          kind: 'appointment_confirmation',
          target: { appointmentId: 'ap-1' },
          payload: { scheduledAt: '2026-11-02T13:00:00.000Z', message: null },
        })
      )
    );
    await inAct(() =>
      hook.result.confirmAction(
        'm-2',
        proposal({
          id: 'a-3',
          kind: 'appointment_decline',
          target: { appointmentId: 'ap-2' },
          payload: { message: 'No atendemos.' },
        })
      )
    );

    expect(serviceOrders.addLogNote).toHaveBeenCalledWith('o-8', 'Llamó el cliente.');
    expect(appointments.confirm).toHaveBeenCalledWith('ap-1', {
      scheduledAt: '2026-11-02T13:00:00.000Z',
      message: null,
    });
    expect(appointments.decline).toHaveBeenCalledWith('ap-2', 'No atendemos.');
  });
});
