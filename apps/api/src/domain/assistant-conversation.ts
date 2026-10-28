/** A record an assistant answer points at, so the screen can link to it. */
export type MessageLinkKind = 'order' | 'vehicle' | 'customer';

export interface MessageLink {
  kind: MessageLinkKind;
  id: string;
  label: string;
}

export type MessageRole = 'user' | 'assistant';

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
