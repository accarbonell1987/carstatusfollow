import type { HttpHelpers } from '@core/core/services';
import { describe, expect, it, vi } from 'vitest';

import { createAssistantExtensions } from './assistant.extensions';

const audio = new Blob([new Uint8Array(8)], { type: 'audio/webm;codecs=opus' });

function setUp() {
  const postForm = vi.fn().mockResolvedValue({ text: 'cambio de aceite' });
  const extensions = createAssistantExtensions(postForm)({} as HttpHelpers, '/assistant');
  const sentForm = () => postForm.mock.calls[0]?.[1] as FormData;
  return { extensions, postForm, sentForm };
}

describe('assistant extensions: transcribe', () => {
  it('names the view that is dictating, so the provider hears its words in context', async () => {
    const { extensions, postForm, sentForm } = setUp();

    await expect(extensions.transcribe(audio, 'intake')).resolves.toBe('cambio de aceite');

    expect(postForm.mock.calls[0]?.[0]).toBe('/assistant/transcribe');
    expect(sentForm().get('profile')).toBe('intake');
    expect((sentForm().get('audio') as File).name).toBe('voice-note.webm');
  });

  it('sends no profile for a box that belongs to no view', async () => {
    const { extensions, sentForm } = setUp();

    await extensions.transcribe(audio);

    expect(sentForm().has('profile')).toBe(false);
  });
});

describe('assistant extensions: dictate', () => {
  const suggestion = {
    diagnosis: 'Pastillas gastadas.',
    findings: [{ description: 'Pastillas al límite', severity: 'urgent' as const }],
    suggestedItems: [],
  };

  it('asks the assistant to complete the view the order is in, naming the order and not its data', async () => {
    const post = vi.fn().mockResolvedValue(suggestion);
    const extensions = createAssistantExtensions(vi.fn())(
      { post } as unknown as HttpHelpers,
      '/assistant'
    );

    await expect(
      extensions.dictate('diagnosis', { text: 'Pastillas al ras', orderId: 'order-1' })
    ).resolves.toEqual(suggestion);

    expect(post).toHaveBeenCalledWith('/assistant/dictation/diagnosis', {
      text: 'Pastillas al ras',
      orderId: 'order-1',
    });
  });

  it('can dictate a diagnosis to the transcriber too', async () => {
    const { extensions, sentForm } = setUp();

    await extensions.transcribe(audio, 'diagnosis');

    expect(sentForm().get('profile')).toBe('diagnosis');
  });
});

describe('assistant extensions: createDraft', () => {
  const request = { text: 'Cambio de aceite', photos: [], audio: null };

  it('sends what the person already typed as JSON, for the API to check', async () => {
    const { extensions, sentForm } = setUp();
    const formState = {
      complaint: 'Ruido al frenar',
      odometer: 84300,
      intake: { fuelLevel: 'half' as const },
    };

    await extensions.createDraft({ ...request, formState });

    expect(JSON.parse(sentForm().get('formState') as string)).toEqual(formState);
  });

  it('sends no form state when there is none', async () => {
    const { extensions, sentForm } = setUp();

    await extensions.createDraft({ ...request, formState: null });
    expect(sentForm().has('formState')).toBe(false);
  });

  it('sends the answered questions as JSON, for the API to add to what it knows', async () => {
    const { extensions, sentForm } = setUp();
    const answers = [{ question: '¿Desde cuándo suena?', answer: 'Hace una semana' }];

    await extensions.createDraft({ ...request, answers });

    expect(JSON.parse(sentForm().get('answers') as string)).toEqual(answers);
  });

  it('sends no answers field when there are none', async () => {
    const { extensions, sentForm } = setUp();

    await extensions.createDraft({ ...request, answers: [] });
    expect(sentForm().has('answers')).toBe(false);
  });

  it('keeps sending a request without answers as before', async () => {
    const { extensions, sentForm } = setUp();

    await extensions.createDraft(request);
    expect(sentForm().has('answers')).toBe(false);
    expect(sentForm().get('text')).toBe('Cambio de aceite');
  });
});

describe('assistant extensions: chat conversations', () => {
  const conversation = { id: 'c-1', title: null, updatedAt: '2026-10-28T12:00:00.000Z' };
  const thread = { conversation, messages: [] };

  function setUpChat() {
    const http = {
      get: vi.fn().mockResolvedValue([conversation]),
      post: vi.fn().mockResolvedValue(thread),
      delete: vi.fn().mockResolvedValue(undefined),
      patch: vi.fn().mockResolvedValue({ id: 'a-1', status: 'done' }),
    };
    const extensions = createAssistantExtensions(vi.fn())(
      http as unknown as HttpHelpers,
      '/assistant'
    );
    return { extensions, http };
  }

  it('lists the person conversations', async () => {
    const { extensions, http } = setUpChat();

    await expect(extensions.listConversations()).resolves.toEqual([conversation]);

    expect(http.get).toHaveBeenCalledWith('/assistant/conversations');
  });

  it('starts a conversation with the first question', async () => {
    const { extensions, http } = setUpChat();

    await expect(extensions.startConversation('¿Qué turnos hay mañana?')).resolves.toEqual(thread);

    expect(http.post).toHaveBeenCalledWith('/assistant/conversations', {
      message: '¿Qué turnos hay mañana?',
    });
  });

  it('opens one conversation with its messages', async () => {
    const { extensions, http } = setUpChat();
    http.get.mockResolvedValue(thread);

    await expect(extensions.getConversation('c-1')).resolves.toEqual(thread);

    expect(http.get).toHaveBeenCalledWith('/assistant/conversations/c-1');
  });

  it('sends a follow-up and gets the question and the answer back', async () => {
    const { extensions, http } = setUpChat();
    http.post.mockResolvedValue({ messages: [] });

    await expect(extensions.sendMessage('c-1', '¿Y los de ayer?')).resolves.toEqual({
      messages: [],
    });

    expect(http.post).toHaveBeenCalledWith('/assistant/conversations/c-1/messages', {
      message: '¿Y los de ayer?',
    });
  });

  it('deletes a conversation', async () => {
    const { extensions, http } = setUpChat();

    await extensions.deleteConversation('c-1');

    expect(http.delete).toHaveBeenCalledWith('/assistant/conversations/c-1');
  });

  it('records what became of a proposal, for the API to keep on the message', async () => {
    const { extensions, http } = setUpChat();

    await expect(
      extensions.updateAction('c-1', 'm-2', 'a-1', { status: 'failed', error: 'No se pudo.' })
    ).resolves.toEqual({ id: 'a-1', status: 'done' });

    expect(http.patch).toHaveBeenCalledWith(
      '/assistant/conversations/c-1/messages/m-2/actions/a-1',
      {
        status: 'failed',
        error: 'No se pudo.',
      }
    );
  });
});
