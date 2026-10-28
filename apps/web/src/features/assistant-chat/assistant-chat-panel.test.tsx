// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AssistantChatPanel } from './assistant-chat-panel';

import {
  accessibleName,
  button,
  click,
  field,
  renderComponent,
  typeInto,
} from '@/test-utils/render-component';
import { inAct } from '@/test-utils/render-hook';
import type { AssistantMessage } from '@/types/entities';

const { toast, assistant, useDictation } = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn() },
  assistant: {
    listConversations: vi.fn(),
    startConversation: vi.fn(),
    getConversation: vi.fn(),
    sendMessage: vi.fn(),
    deleteConversation: vi.fn(),
  },
  useDictation: vi.fn(),
}));

vi.mock('sonner', () => ({ toast }));
vi.mock('@/hooks/use-domain-services', () => ({ useDomainServices: () => ({ assistant }) }));
vi.mock('@/hooks/use-dictation', () => ({ useDictation }));

const conversation = {
  id: 'c-1',
  title: 'Turnos de mañana',
  updatedAt: '2026-10-28T15:00:00.000Z',
};
const answer: AssistantMessage = {
  id: 'm-2',
  role: 'assistant',
  content: 'Hay una orden esperando repuestos.',
  links: [{ kind: 'order', id: 'o-1', label: 'OT-1042' }],
  createdAt: '2026-10-28T15:00:01.000Z',
};
const question: AssistantMessage = {
  id: 'm-1',
  role: 'user',
  content: '¿Qué órdenes están esperando repuestos?',
  links: [],
  createdAt: '2026-10-28T15:00:00.000Z',
};

let mounted: Awaited<ReturnType<typeof renderComponent>> | null = null;
const render = async (open = true) => {
  mounted = await renderComponent(<AssistantChatPanel open={open} onOpenChange={vi.fn()} />);
};
const input = () => field('Escribí tu pregunta');
const pressEnter = (shiftKey = false) =>
  inAct(() => {
    input()?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', shiftKey, bubbles: true, cancelable: true })
    );
  });

afterEach(async () => {
  await mounted?.unmount();
  mounted = null;
});
beforeEach(() => {
  vi.clearAllMocks();
  useDictation.mockReturnValue({
    isSupported: false,
    isListening: false,
    isTranscribing: false,
    interim: '',
    start: vi.fn(),
    stop: vi.fn(),
  });
  assistant.listConversations.mockResolvedValue([]);
  assistant.startConversation.mockResolvedValue({ conversation, messages: [question, answer] });
});

describe('AssistantChatPanel', () => {
  it('offers three example questions on an empty chat and sends the one that is tapped', async () => {
    await render();

    expect(button('¿Qué turnos hay mañana?')).not.toBeNull();
    expect(button('¿Cuántas órdenes entregamos esta semana?')).not.toBeNull();

    await click(button('¿Qué órdenes están esperando repuestos?'));

    expect(assistant.startConversation).toHaveBeenCalledWith(
      '¿Qué órdenes están esperando repuestos?'
    );
    expect(document.body.textContent).toContain('Hay una orden esperando repuestos.');
    expect(button('¿Qué turnos hay mañana?')).toBeNull();
  });

  it('shows what an answer points at as a link to where the shop already shows it', async () => {
    await render();
    await click(button('¿Qué órdenes están esperando repuestos?'));

    const chip = [...document.querySelectorAll('a')].find((a) => a.textContent === 'OT-1042');

    expect(chip?.getAttribute('href')).toBe('/orders/o-1');
  });

  it('sends with Enter, and Shift+Enter leaves the line break to the box', async () => {
    await render();
    await typeInto(input(), 'Hola');

    await pressEnter(true);
    expect(assistant.startConversation).not.toHaveBeenCalled();

    await pressEnter();
    expect(assistant.startConversation).toHaveBeenCalledWith('Hola');
    expect(input()?.value).toBe('');
  });

  it('sends with the Enviar button, which waits for something written', async () => {
    await render();
    expect((button('Enviar') as HTMLButtonElement).disabled).toBe(true);

    await typeInto(input(), 'Hola');
    await click(button('Enviar'));

    expect(assistant.startConversation).toHaveBeenCalledWith('Hola');
  });

  it('counts the characters and caps the box at 2000', async () => {
    await render();
    await typeInto(input(), 'Hola');

    expect(document.body.textContent).toContain('Máximo 2000 caracteres (4/2000).');
    expect(input()?.maxLength).toBe(2000);
  });

  it('says "Pensando…" until the answer arrives', async () => {
    let resolve: (value: unknown) => void = () => undefined;
    assistant.startConversation.mockReturnValue(new Promise((done) => (resolve = done)));
    await render();
    await typeInto(input(), 'Hola');

    await click(button('Enviar'));
    expect(document.body.textContent).toContain('Pensando…');
    expect(document.body.textContent).toContain('Hola');

    await inAct(() => {
      resolve({ conversation, messages: [question, answer] });
    });
    expect(document.body.textContent).not.toContain('Pensando…');
  });

  it('tells the person the owner has to turn the assistant on', async () => {
    const { ServiceError } = await import('@core/core/errors');
    assistant.startConversation.mockRejectedValue(
      new ServiceError('Conflict', 409, 'ERR_BAD_REQUEST', '/assistant', {
        response: { status: 409, data: { error: { code: 'AI_NOT_CONFIGURED' } } },
      })
    );
    await render();
    await typeInto(input(), 'Hola');

    await click(button('Enviar'));

    expect(document.body.textContent).toContain(
      'El asistente no está configurado. El dueño lo activa en Configuración › Asistente.'
    );
  });

  it('lists past conversations, opens one and deletes it only after confirming', async () => {
    assistant.listConversations.mockResolvedValue([conversation]);
    assistant.getConversation.mockResolvedValue({ conversation, messages: [question, answer] });
    assistant.deleteConversation.mockResolvedValue(undefined);
    await render();

    await click(button('Conversaciones anteriores'));
    expect(document.body.textContent).toContain('Turnos de mañana');

    await click(button('Borrar la conversación "Turnos de mañana"'));
    expect(assistant.deleteConversation).not.toHaveBeenCalled();
    expect(document.body.textContent).toContain('Vas a borrar');

    await click(button('Borrar'));
    expect(assistant.deleteConversation).toHaveBeenCalledWith('c-1');
    expect(document.body.textContent).not.toContain('Turnos de mañana');
  });

  it('opens a past conversation from the list and goes back to a blank one with "Nueva conversación"', async () => {
    assistant.listConversations.mockResolvedValue([conversation]);
    assistant.getConversation.mockResolvedValue({ conversation, messages: [question, answer] });
    await render();

    await click(button('Conversaciones anteriores'));
    await click(button(/Turnos de mañana/));
    expect(document.body.textContent).toContain('Hay una orden esperando repuestos.');

    await click(button('Nueva conversación'));
    expect(document.body.textContent).not.toContain('Hay una orden esperando repuestos.');
    expect(button('¿Qué turnos hay mañana?')).not.toBeNull();
  });

  it('names the box for a screen reader', async () => {
    await render();

    expect(input() && accessibleName(input() as HTMLElement)).toBe('Escribí tu pregunta');
  });
});
