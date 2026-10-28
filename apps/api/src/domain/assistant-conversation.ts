import type { ServiceOrderStatus } from './service-order.js';

/** A record an assistant answer points at, so the screen can link to it. */
export type MessageLinkKind = 'order' | 'vehicle' | 'customer';

export interface MessageLink {
  kind: MessageLinkKind;
  id: string;
  label: string;
}

export type MessageRole = 'user' | 'assistant';

/** What the assistant may propose. It never runs any of them: the person confirms each one. */
export type ActionKind =
  'order_status' | 'log_note' | 'appointment_confirmation' | 'appointment_decline';

/** pending until the person confirms (done), dismisses it, or the endpoint refused it (failed). */
export type ActionStatus = 'pending' | 'done' | 'dismissed' | 'failed';

/** A change the assistant proposed with an answer, to be confirmed with a click. */
export interface MessageAction {
  id: string;
  kind: ActionKind;
  status: ActionStatus;
  /** One line for the card, in Spanish. */
  summary: string;
  detail: string | null;
  target: { orderId?: string; orderNumber?: number; appointmentId?: string };
  payload: {
    status?: ServiceOrderStatus;
    text?: string;
    /** ISO instant. */
    scheduledAt?: string;
    message?: string | null;
  };
  error: string | null;
}

/** How a person's click is recorded on a proposal; the proposal itself never changes. */
export interface MessageActionOutcome {
  status: Exclude<ActionStatus, 'pending'>;
  error?: string | null | undefined;
}

/** A chat a staff member keeps with the shop assistant; it is theirs alone. */
export interface Conversation {
  id: string;
  shopId: string;
  userId: string;
  title: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/** One turn of a conversation: what was asked or what the assistant answered. */
export interface ConversationMessage {
  id: string;
  conversationId: string;
  shopId: string;
  role: MessageRole;
  content: string;
  links: MessageLink[];
  /** What the assistant proposed with this answer; empty when nothing. */
  actions: MessageAction[];
  /** The model that answered; null for what the person typed. */
  model: string | null;
  inputTokens: number | null;
  outputTokens: number | null;
  cacheReadTokens: number | null;
  createdAt: Date;
}

const LINK_KINDS: readonly string[] = ['order', 'vehicle', 'customer'] satisfies MessageLinkKind[];

function isMessageLink(value: unknown): value is MessageLink {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const { kind, id, label } = value as Record<string, unknown>;
  return (
    typeof kind === 'string' &&
    LINK_KINDS.includes(kind) &&
    typeof id === 'string' &&
    typeof label === 'string'
  );
}

/** Reads the links stored with a message (a JSON column), keeping only the valid ones. */
export function parseMessageLinks(stored: unknown): MessageLink[] {
  if (!Array.isArray(stored)) {
    return [];
  }
  return stored.filter(isMessageLink).map(({ kind, id, label }) => ({ kind, id, label }));
}

const ACTION_KINDS: readonly string[] = [
  'order_status',
  'log_note',
  'appointment_confirmation',
  'appointment_decline',
] satisfies ActionKind[];
const ACTION_STATUSES: readonly string[] = [
  'pending',
  'done',
  'dismissed',
  'failed',
] satisfies ActionStatus[];
const ORDER_STATUSES: readonly string[] = [
  'received',
  'in_progress',
  'waiting_parts',
  'finished',
  'delivered',
  'cancelled',
] satisfies ServiceOrderStatus[];

const isText = (value: unknown): value is string => typeof value === 'string' && value !== '';
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** One stored action with only the fields of the contract, or null when it is not valid. */
function toMessageAction(value: unknown): MessageAction | null {
  if (!isRecord(value)) {
    return null;
  }
  const { id, kind, status, summary, detail, target, payload, error } = value;
  if (
    !isText(id) ||
    typeof kind !== 'string' ||
    !ACTION_KINDS.includes(kind) ||
    typeof status !== 'string' ||
    !ACTION_STATUSES.includes(status) ||
    typeof summary !== 'string' ||
    !(detail === null || typeof detail === 'string') ||
    !(error === null || typeof error === 'string') ||
    !isRecord(target) ||
    !isRecord(payload)
  ) {
    return null;
  }
  const action: MessageAction = {
    id,
    kind: kind as ActionKind,
    status: status as ActionStatus,
    summary,
    detail,
    target: {},
    payload: {},
    error,
  };
  // Each kind carries what running it needs; an action without it could not be confirmed.
  if (kind === 'order_status' || kind === 'log_note') {
    if (!isText(target['orderId'])) {
      return null;
    }
    action.target.orderId = target['orderId'];
    if (typeof target['orderNumber'] === 'number' && Number.isInteger(target['orderNumber'])) {
      action.target.orderNumber = target['orderNumber'];
    }
  } else {
    if (!isText(target['appointmentId'])) {
      return null;
    }
    action.target.appointmentId = target['appointmentId'];
  }
  if (kind === 'order_status') {
    const next = payload['status'];
    if (typeof next !== 'string' || !ORDER_STATUSES.includes(next)) {
      return null;
    }
    action.payload.status = next as ServiceOrderStatus;
  } else if (kind === 'log_note') {
    if (!isText(payload['text'])) {
      return null;
    }
    action.payload.text = payload['text'];
  } else {
    if (kind === 'appointment_confirmation') {
      const when = payload['scheduledAt'];
      if (!isText(when) || Number.isNaN(Date.parse(when))) {
        return null;
      }
      action.payload.scheduledAt = when;
    }
    const message = payload['message'];
    if (typeof message === 'string' || message === null) {
      action.payload.message = message;
    }
  }
  return action;
}

/** Reads the actions stored with a message (a JSON column), keeping only the valid ones. */
export function parseMessageActions(stored: unknown): MessageAction[] {
  if (!Array.isArray(stored)) {
    return [];
  }
  return stored.flatMap((item): MessageAction[] => {
    const action = toMessageAction(item);
    return action ? [action] : [];
  });
}
