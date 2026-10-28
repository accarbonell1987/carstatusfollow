import type { ChatModels } from '../assistant/index.js';
import {
  CHAT_HISTORY_LIMIT,
  chatSystemPrompt,
  titleOf,
  toChatHistory,
} from '../domain/assistant-chat.js';
import type { Conversation, ConversationMessage } from '../domain/assistant-conversation.js';
import type { AuthContext } from '../domain/auth.js';
import { calendarDateIn } from '../domain/maintenance.js';
import { AppError, NotFoundError } from '../errors.js';
import type {
  AssistantConversationRepository,
  ConversationWithMessages,
} from '../repositories/assistant-conversations/index.js';
import type { AssistantRunRepository } from '../repositories/assistant-runs/index.js';
import type { ShopRepository } from '../repositories/shops/index.js';

import { AiChatFailedError } from './assistant-chat-errors.js';
import { createChatTools, type ChatToolServices } from './assistant-chat-tools.js';
import type { AssistantSettingsService } from './assistant-settings.service.js';

interface AssistantChatDependencies {
  settings: Pick<AssistantSettingsService, 'forSummary'>;
  models: ChatModels;
  shops: Pick<ShopRepository, 'findProfile'>;
  tools: ChatToolServices;
  /** Each answer's cost, for the owner's usage panel. */
  runs?: Pick<AssistantRunRepository, 'create'> | undefined;
  now?: (() => Date) | undefined;
}

/**
 * The staff's chat with the shop assistant. A conversation is its starter's alone: every read
 * loads it with `findForUser` first, so another person's or shop's is a 404. A question and its
 * answer are kept together once the model has answered; when it fails nothing is kept (not even
 * the question, nor a new conversation), so a conversation never ends on an unanswered turn and
 * the person simply asks again.
 */
export class AssistantChatService {
  constructor(
    private readonly conversations: AssistantConversationRepository,
    private readonly dependencies: AssistantChatDependencies
  ) {}

  list(auth: AuthContext): Promise<Conversation[]> {
    return this.conversations.listForUser(auth.shopId, auth.userId);
  }

  async get(auth: AuthContext, id: string): Promise<ConversationWithMessages> {
    return this.owned(auth, id);
  }

  async remove(auth: AuthContext, id: string): Promise<void> {
    if (!(await this.conversations.deleteForUser(auth.shopId, auth.userId, id))) {
      throw new NotFoundError('Conversation', id);
    }
  }

  async start(
    auth: AuthContext,
    message: string
  ): Promise<{ conversation: Conversation; messages: ConversationMessage[] }> {
    const reply = await this.reply(auth, [], message);
    const conversation = await this.conversations.create(
      auth.shopId,
      auth.userId,
      titleOf(message)
    );
    const messages = await this.keep(auth, conversation.id, message, reply);
    return { conversation, messages };
  }

  async send(auth: AuthContext, id: string, message: string): Promise<ConversationMessage[]> {
    const conversation = await this.owned(auth, id);
    const recent = await this.conversations.recentMessages(
      auth.shopId,
      conversation.id,
      CHAT_HISTORY_LIMIT
    );
    const reply = await this.reply(auth, recent, message);
    return this.keep(auth, conversation.id, message, reply);
  }

  private async owned(auth: AuthContext, id: string): Promise<ConversationWithMessages> {
    const found = await this.conversations.findForUser(auth.shopId, auth.userId, id);
    if (!found) {
      throw new NotFoundError('Conversation', id);
    }
    return found;
  }

  private async reply(auth: AuthContext, stored: readonly ConversationMessage[], message: string) {
    const { settings, models, shops, tools: services, now } = this.dependencies;
    const access = await settings.forSummary(auth.shopId);
    const shop = await shops.findProfile(auth.shopId);
    if (!shop) {
      throw new NotFoundError('Shop', auth.shopId);
    }
    // Earlier answers were checked when they were given, so a follow-up may link to them again.
    const tools = createChatTools(services, auth);
    for (const link of stored.flatMap((turn) => turn.links)) {
      tools.seen.add(link.kind, link.id);
    }
    const history = toChatHistory(stored.map(({ role, content }) => ({ role, text: content })));
    try {
      const result = await models[access.provider].chat({
        apiKey: access.apiKey,
        model: access.model,
        system: chatSystemPrompt({
          today: calendarDateIn(now?.() ?? new Date(), shop.timezone),
          timezone: shop.timezone,
          currency: shop.currency,
          isOwner: auth.role === 'owner',
        }),
        messages: [...history, { role: 'user', text: message }],
        tools: tools.definitions,
        runTool: tools.run,
        failure: (reason) => new AiChatFailedError(reason),
      });
      return { ...result, links: tools.seen.keep(result.links) };
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      console.error('The shop assistant chat failed:', error);
      throw new AiChatFailedError('the model did not answer');
    }
  }

  private async keep(
    auth: AuthContext,
    conversationId: string,
    message: string,
    reply: Awaited<ReturnType<AssistantChatService['reply']>>
  ): Promise<ConversationMessage[]> {
    const saved = await this.conversations.addMessages(auth.shopId, conversationId, [
      { role: 'user', content: message },
      {
        role: 'assistant',
        content: reply.answer,
        links: reply.links,
        model: reply.usage.model,
        inputTokens: reply.usage.inputTokens,
        outputTokens: reply.usage.outputTokens,
        cacheReadTokens: reply.usage.cacheReadTokens,
      },
    ]);
    if (!saved) {
      throw new NotFoundError('Conversation', conversationId);
    }
    await this.dependencies.runs
      ?.create(auth.shopId, { ...reply.usage, task: 'chat', createdById: auth.userId })
      .catch((error: unknown) => {
        console.warn('Recording the chat run failed', error);
      });
    return saved;
  }
}
