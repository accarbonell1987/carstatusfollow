import {
  parseMessageActions,
  parseMessageLinks,
  type Conversation,
  type ConversationMessage,
  type MessageAction,
  type MessageActionOutcome,
} from '../../domain/assistant-conversation.js';

import type {
  AssistantConversationRepository,
  ConversationWithMessages,
  NewConversationMessage,
} from './assistant-conversation.repository.js';

/** In-memory implementation for tests. */
export class AssistantConversationInMemoryRepository implements AssistantConversationRepository {
  readonly conversations: Conversation[] = [];
  readonly messages: ConversationMessage[] = [];
  private nextConversation = 1;
  private nextMessage = 1;

  listForUser(shopId: string, userId: string): Promise<Conversation[]> {
    return Promise.resolve(
      this.conversations
        .filter((item) => item.shopId === shopId && item.userId === userId)
        .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
    );
  }

  create(shopId: string, userId: string, title: string | null): Promise<Conversation> {
    const now = new Date();
    const conversation: Conversation = {
      id: `assistant-conversation-${String(this.nextConversation++)}`,
      shopId,
      userId,
      title,
      createdAt: now,
      updatedAt: now,
    };
    this.conversations.push(conversation);
    return Promise.resolve(conversation);
  }

  findForUser(
    shopId: string,
    userId: string,
    id: string
  ): Promise<ConversationWithMessages | null> {
    const conversation = this.conversations.find(
      (item) => item.id === id && item.shopId === shopId && item.userId === userId
    );
    if (!conversation) {
      return Promise.resolve(null);
    }
    return Promise.resolve({ ...conversation, messages: this.messagesOf(shopId, id) });
  }

  addMessages(
    shopId: string,
    conversationId: string,
    messages: NewConversationMessage[]
  ): Promise<ConversationMessage[] | null> {
    const conversation = this.conversations.find(
      (item) => item.id === conversationId && item.shopId === shopId
    );
    if (!conversation) {
      return Promise.resolve(null);
    }
    const now = new Date();
    const stored = messages.map((message): ConversationMessage => ({
      id: `assistant-message-${String(this.nextMessage++)}`,
      conversationId,
      shopId,
      role: message.role,
      content: message.content,
      links: message.links ?? [],
      actions: message.actions ?? [],
      model: message.model ?? null,
      inputTokens: message.inputTokens ?? null,
      outputTokens: message.outputTokens ?? null,
      cacheReadTokens: message.cacheReadTokens ?? null,
      createdAt: now,
    }));
    this.messages.push(...stored);
    conversation.updatedAt = now;
    return Promise.resolve(stored);
  }

  updateAction(
    shopId: string,
    conversationId: string,
    messageId: string,
    actionId: string,
    outcome: MessageActionOutcome
  ): Promise<MessageAction | null> {
    const message = this.messages.find(
      (item) =>
        item.id === messageId && item.conversationId === conversationId && item.shopId === shopId
    );
    // Through the parser, as a read does: an invalid stored action is not there to update.
    const actions = parseMessageActions(message?.actions);
    const action = actions.find((item) => item.id === actionId);
    if (!message || action?.status !== 'pending') {
      return Promise.resolve(null);
    }
    const updated: MessageAction = {
      ...action,
      status: outcome.status,
      error: outcome.status === 'failed' ? (outcome.error ?? null) : null,
    };
    message.actions = actions.map((item) => (item.id === actionId ? updated : item));
    return Promise.resolve(updated);
  }

  deleteForUser(shopId: string, userId: string, id: string): Promise<boolean> {
    const index = this.conversations.findIndex(
      (item) => item.id === id && item.shopId === shopId && item.userId === userId
    );
    if (index === -1) {
      return Promise.resolve(false);
    }
    this.conversations.splice(index, 1);
    const kept = this.messages.filter((message) => message.conversationId !== id);
    this.messages.splice(0, this.messages.length, ...kept);
    return Promise.resolve(true);
  }

  recentMessages(
    shopId: string,
    conversationId: string,
    limit: number
  ): Promise<ConversationMessage[]> {
    if (limit <= 0) {
      return Promise.resolve([]);
    }
    return Promise.resolve(this.messagesOf(shopId, conversationId).slice(-limit));
  }

  /**
   * Read like the Prisma repository does: by time (a stable sort keeps the order of messages
   * stored together), with invalid stored links and actions dropped.
   */
  private messagesOf(shopId: string, conversationId: string): ConversationMessage[] {
    return this.messages
      .filter((message) => message.shopId === shopId && message.conversationId === conversationId)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .map((message) => ({
        ...message,
        links: parseMessageLinks(message.links),
        actions: parseMessageActions(message.actions),
      }));
  }
}
