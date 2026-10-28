import type {
  Conversation,
  ConversationMessage,
  MessageLink,
  MessageRole,
} from '../../domain/assistant-conversation.js';

/** A message to add; the links and usage are optional (a typed message has neither). */
export interface NewConversationMessage {
  role: MessageRole;
  content: string;
  links?: MessageLink[];
  model?: string;
  inputTokens?: number;
  outputTokens?: number;
  cacheReadTokens?: number;
}

export interface ConversationWithMessages extends Conversation {
  messages: ConversationMessage[];
}

/**
 * Every method takes the shop first, and the ones a person calls also take the user: a
 * conversation belongs to who started it, so another person's (the owner's included) or
 * another shop's is never found, listed or deleted.
 */
export interface AssistantConversationRepository {
  /** The person's conversations in the shop, the most recently active first. */
  listForUser(shopId: string, userId: string): Promise<Conversation[]>;
  create(shopId: string, userId: string, title: string | null): Promise<Conversation>;
  /** The conversation with its messages, oldest first; null when it is not theirs. */
  findForUser(shopId: string, userId: string, id: string): Promise<ConversationWithMessages | null>;
  /**
   * Adds the messages in order and moves the conversation to the top of the list. Null (and
   * nothing written) when the conversation is not in the shop; the caller checks the owner
   * with `findForUser` first.
   */
  addMessages(
    shopId: string,
    conversationId: string,
    messages: NewConversationMessage[]
  ): Promise<ConversationMessage[] | null>;
  /** True when it was theirs and is gone, with its messages. */
  deleteForUser(shopId: string, userId: string, id: string): Promise<boolean>;
  /** The last `limit` messages of the conversation, oldest first: the context of a follow-up. */
  recentMessages(
    shopId: string,
    conversationId: string,
    limit: number
  ): Promise<ConversationMessage[]>;
}
