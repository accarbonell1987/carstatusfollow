import { ServiceError } from '@core/core/errors';

import { routes } from '@/shared';
import type {
  AssistantConversation,
  AssistantMessage,
  AssistantMessageLink,
} from '@/types/entities';

/** What the API takes for one question (contract C: 1..2000 characters). */
export const MAX_CHAT_MESSAGE_LENGTH = 2000;

/** Shown when the shop has not turned the assistant on; the API answers 409 AI_NOT_CONFIGURED. */
export const NOT_CONFIGURED_MESSAGE =
  'El asistente no está configurado. El dueño lo activa en Configuración › Asistente.';

/** Questions the empty panel offers, so the person sees what to ask. */
export const exampleQuestions = [
  '¿Qué órdenes están esperando repuestos?',
  '¿Cuántas órdenes entregamos esta semana?',
  '¿Qué turnos hay mañana?',
] as const;

const PENDING_PREFIX = 'pending-';

/** The question as shown the moment it is sent, before the API has kept it. */
export function optimisticMessage(text: string, now: Date): AssistantMessage {
  return {
    id: `${PENDING_PREFIX}${String(now.getTime())}`,
    role: 'user',
    content: text,
    links: [],
    actions: [],
    createdAt: now.toISOString(),
  };
}

/**
 * What the thread shows once the API answers: the pending question gives way to the messages
 * it kept, and a message already shown is not repeated.
 */
export function mergeMessages(
  current: AssistantMessage[],
  incoming: AssistantMessage[]
): AssistantMessage[] {
  const kept = current.filter((item) => !item.id.startsWith(PENDING_PREFIX));
  const known = new Set(kept.map((item) => item.id));
  return [...kept, ...incoming.filter((item) => !known.has(item.id))];
}

/** A conversation the API has not named yet still needs something to read in the list. */
export function conversationTitle(conversation: AssistantConversation): string {
  const title = conversation.title?.trim() ?? '';
  return title === '' ? 'Conversación sin título' : title;
}

/** The conversation that was just touched goes first, with a single copy in the list. */
export function upsertConversation(
  list: AssistantConversation[],
  conversation: AssistantConversation
): AssistantConversation[] {
  return [conversation, ...list.filter((item) => item.id !== conversation.id)];
}

/** Where each thing an answer points at is already shown in the shop. */
export function linkHref(link: AssistantMessageLink): string {
  switch (link.kind) {
    case 'order':
      return routes.serviceOrder(link.id);
    case 'vehicle':
      return routes.vehicleHistory(link.id);
    case 'customer':
      return routes.customerHistory(link.id);
  }
}

export function describeMessageCounter(text: string): string {
  return `Máximo ${String(MAX_CHAT_MESSAGE_LENGTH)} caracteres (${String(text.length)}/${String(MAX_CHAT_MESSAGE_LENGTH)}).`;
}

export function canSendMessage(text: string): boolean {
  return text.trim() !== '' && text.length <= MAX_CHAT_MESSAGE_LENGTH;
}

/** Enter sends; Shift+Enter is a new line; Enter that confirms an accent or IME word is not Enter. */
export function isSendKey(event: { key: string; shiftKey: boolean; isComposing: boolean }) {
  return event.key === 'Enter' && !event.shiftKey && !event.isComposing;
}

/** The shop has not set up the assistant: the API's own 409 code, from the error envelope. */
export function isAiNotConfigured(error: unknown): boolean {
  if (!(error instanceof ServiceError)) {
    return false;
  }
  const { originalError } = error;
  if (typeof originalError !== 'object' || originalError === null) {
    return false;
  }
  const data = (originalError as { response?: { data?: unknown } }).response?.data;
  if (typeof data !== 'object' || data === null || !('error' in data)) {
    return false;
  }
  return (data as { error?: { code?: unknown } }).error?.code === 'AI_NOT_CONFIGURED';
}

const dayFormat = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short' });

/** "28 oct": when a past conversation was last used. */
export function formatConversationDay(isoInstant: string): string {
  return dayFormat.format(new Date(isoInstant)).replace('.', '');
}
