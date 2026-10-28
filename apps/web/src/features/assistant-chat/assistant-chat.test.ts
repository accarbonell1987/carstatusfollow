import { ServiceError } from '@core/core/errors';
import { describe, expect, it } from 'vitest';

import {
  canSendMessage,
  conversationTitle,
  describeMessageCounter,
  formatConversationDay,
  isAiNotConfigured,
  isSendKey,
  linkHref,
  mergeMessages,
  optimisticMessage,
  upsertConversation,
} from './assistant-chat';

import type { AssistantConversation, AssistantMessage } from '@/types/entities';

const message = (id: string, role: AssistantMessage['role'] = 'user'): AssistantMessage => ({
  id,
  role,
  content: `text ${id}`,
  links: [],
  actions: [],
  createdAt: '2026-10-28T12:00:00.000Z',
});

describe('mergeMessages', () => {
  it('replaces the pending question with what the API kept, in order', () => {
    const pending = optimisticMessage('¿Qué turnos hay?', new Date('2026-10-28T12:00:00Z'));

    const merged = mergeMessages(
      [message('m-1'), message('m-2', 'assistant'), pending],
      [message('m-3'), message('m-4', 'assistant')]
    );

    expect(merged.map((item) => item.id)).toEqual(['m-1', 'm-2', 'm-3', 'm-4']);
  });

  it('does not repeat a message it already has', () => {
    const merged = mergeMessages([message('m-1')], [message('m-1'), message('m-2', 'assistant')]);

    expect(merged.map((item) => item.id)).toEqual(['m-1', 'm-2']);
  });
});

describe('optimisticMessage', () => {
  it('is a user message with the text as typed and no links', () => {
    const pending = optimisticMessage('Hola', new Date('2026-10-28T12:00:00Z'));

    expect(pending).toMatchObject({
      role: 'user',
      content: 'Hola',
      links: [],
      actions: [],
      createdAt: '2026-10-28T12:00:00.000Z',
    });
  });
});

describe('conversationTitle', () => {
  const conversation = (title: string | null): AssistantConversation => ({
    id: 'c-1',
    title,
    updatedAt: '2026-10-28T12:00:00.000Z',
  });

  it('uses the title the API gave', () => {
    expect(conversationTitle(conversation('  Órdenes esperando repuestos '))).toBe(
      'Órdenes esperando repuestos'
    );
  });

  it('falls back to a plain name when there is none', () => {
    expect(conversationTitle(conversation(null))).toBe('Conversación sin título');
    expect(conversationTitle(conversation('   '))).toBe('Conversación sin título');
  });
});

describe('upsertConversation', () => {
  const at = (id: string, updatedAt: string): AssistantConversation => ({
    id,
    title: id,
    updatedAt,
  });

  it('puts the touched conversation first and keeps one copy of it', () => {
    const list = [at('a', '2026-10-28T10:00:00Z'), at('b', '2026-10-27T10:00:00Z')];

    const next = upsertConversation(list, at('b', '2026-10-28T11:00:00Z'));

    expect(next.map((item) => item.id)).toEqual(['b', 'a']);
  });
});

describe('linkHref', () => {
  it('opens each kind where the shop already shows it', () => {
    expect(linkHref({ kind: 'order', id: 'o-1', label: 'OT-1' })).toBe('/orders/o-1');
    expect(linkHref({ kind: 'vehicle', id: 'v-1', label: 'AB123CD' })).toBe('/history/v-1');
    expect(linkHref({ kind: 'customer', id: 'c-1', label: 'Ana' })).toBe('/orders?customerId=c-1');
  });
});

describe('message box', () => {
  it('counts the characters against the limit', () => {
    expect(describeMessageCounter('Hola')).toBe('Máximo 2000 caracteres (4/2000).');
  });

  it('sends only something written and within the limit', () => {
    expect(canSendMessage('   ')).toBe(false);
    expect(canSendMessage('Hola')).toBe(true);
    expect(canSendMessage('a'.repeat(2000))).toBe(true);
    expect(canSendMessage('a'.repeat(2001))).toBe(false);
  });

  it('sends with Enter and keeps Shift+Enter for a new line', () => {
    expect(isSendKey({ key: 'Enter', shiftKey: false, isComposing: false })).toBe(true);
    expect(isSendKey({ key: 'Enter', shiftKey: true, isComposing: false })).toBe(false);
    expect(isSendKey({ key: 'a', shiftKey: false, isComposing: false })).toBe(false);
    // Confirming an accent or an IME word is not sending.
    expect(isSendKey({ key: 'Enter', shiftKey: false, isComposing: true })).toBe(false);
  });
});

describe('isAiNotConfigured', () => {
  it('recognises the API code in the error envelope', () => {
    const error = new ServiceError('Conflict', 409, 'ERR_BAD_REQUEST', '/assistant', {
      response: { status: 409, data: { success: false, error: { code: 'AI_NOT_CONFIGURED' } } },
    });

    expect(isAiNotConfigured(error)).toBe(true);
  });

  it('is false for any other failure', () => {
    const other = new ServiceError('Bad gateway', 502, 'ERR_BAD_RESPONSE', '/assistant', {
      response: { status: 502, data: { success: false, error: { code: 'AI_CHAT_FAILED' } } },
    });

    expect(isAiNotConfigured(other)).toBe(false);
    expect(isAiNotConfigured(new Error('x'))).toBe(false);
  });
});

describe('formatConversationDay', () => {
  it('writes the day and the short month', () => {
    expect(formatConversationDay('2026-10-28T15:00:00.000Z')).toBe('28 oct');
  });
});
