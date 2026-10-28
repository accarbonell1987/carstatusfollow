// @vitest-environment jsdom
import { ServiceError } from '@core/core/errors';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { NOT_CONFIGURED_MESSAGE } from './assistant-chat';
import { useAssistantChat } from './use-assistant-chat';

import { inAct, renderHook } from '@/test-utils/render-hook';
import type { AssistantMessage } from '@/types/entities';

const { toast, assistant } = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn() },
  assistant: {
    listConversations: vi.fn(),
    startConversation: vi.fn(),
    getConversation: vi.fn(),
    sendMessage: vi.fn(),
    deleteConversation: vi.fn(),
  },
}));

vi.mock('sonner', () => ({ toast }));
vi.mock('@/hooks/use-domain-services', () => ({ useDomainServices: () => ({ assistant }) }));

const message = (
  id: string,
  role: AssistantMessage['role'],
  content: string
): AssistantMessage => ({
  id,
  role,
  content,
  links: [],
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
