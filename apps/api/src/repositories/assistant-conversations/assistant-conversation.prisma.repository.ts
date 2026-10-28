import { parseMessageActions, parseMessageLinks } from '../../domain/assistant-conversation.js';
import type {
  Conversation,
  ConversationMessage,
  MessageAction,
  MessageActionOutcome,
  MessageRole,
} from '../../domain/assistant-conversation.js';
import { Prisma } from '../../generated/prisma/client.js';
import type { PrismaClient } from '../../generated/prisma/client.js';

import type {
  AssistantConversationRepository,
  ConversationWithMessages,
  NewConversationMessage,
} from './assistant-conversation.repository.js';

interface MessageRow {
  id: string;
  conversationId: string;
  shopId: string;
  role: string;
  content: string;
  links: Prisma.JsonValue | null;
  actions: Prisma.JsonValue | null;
  model: string | null;
  inputTokens: number | null;
  outputTokens: number | null;
  cacheReadTokens: number | null;
  createdAt: Date;
}

function toMessage(row: MessageRow): ConversationMessage {
  return {
    ...row,
    role: row.role as MessageRole,
    links: parseMessageLinks(row.links),
    actions: parseMessageActions(row.actions),
  };
}

const CHRONOLOGICAL = [{ createdAt: 'asc' }, { id: 'asc' }] as const;

export class AssistantConversationPrismaRepository implements AssistantConversationRepository {
  constructor(private readonly database: PrismaClient) {}

  listForUser(shopId: string, userId: string): Promise<Conversation[]> {
    return this.database.assistantConversation.findMany({
      where: { shopId, userId },
      orderBy: { updatedAt: 'desc' },
    });
  }

  create(shopId: string, userId: string, title: string | null): Promise<Conversation> {
    return this.database.assistantConversation.create({ data: { shopId, userId, title } });
  }

  async findForUser(
    shopId: string,
    userId: string,
    id: string
  ): Promise<ConversationWithMessages | null> {
    const row = await this.database.assistantConversation.findFirst({
      where: { id, shopId, userId },
      include: { messages: { orderBy: [...CHRONOLOGICAL] } },
    });
    return row && { ...row, messages: row.messages.map(toMessage) };
  }

  addMessages(
    shopId: string,
    conversationId: string,
    messages: NewConversationMessage[]
  ): Promise<ConversationMessage[] | null> {
    return this.database.$transaction(async (tx) => {
      const now = new Date();
      const touched = await tx.assistantConversation.updateMany({
        where: { id: conversationId, shopId },
        data: { updatedAt: now },
      });
      if (touched.count === 0) {
        return null;
      }
      const stored: ConversationMessage[] = [];
      for (const [index, message] of messages.entries()) {
        const row = await tx.assistantMessage.create({
          data: {
            conversationId,
            shopId,
            role: message.role,
            content: message.content,
            links: message.links?.length
              ? (message.links as unknown as Prisma.InputJsonValue)
              : Prisma.DbNull,
            actions: message.actions?.length
              ? (message.actions as unknown as Prisma.InputJsonValue)
              : Prisma.DbNull,
            model: message.model ?? null,
            inputTokens: message.inputTokens ?? null,
            outputTokens: message.outputTokens ?? null,
            cacheReadTokens: message.cacheReadTokens ?? null,
            // One tick apart, so the messages of one call keep their order when read back.
            createdAt: new Date(now.getTime() + index),
          },
        });
        stored.push(toMessage(row));
      }
      return stored;
    });
  }

  updateAction(
    shopId: string,
    conversationId: string,
    messageId: string,
    actionId: string,
    outcome: MessageActionOutcome
  ): Promise<MessageAction | null> {
    return this.database.$transaction(async (tx) => {
      // The row stays locked until the write: a second click waits, then finds it not pending.
      const locked = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM assistant_messages
        WHERE id = ${messageId} AND conversation_id = ${conversationId} AND shop_id = ${shopId}
        FOR UPDATE`;
      if (locked.length === 0) {
        return null;
      }
      const row = await tx.assistantMessage.findUnique({
        where: { id: messageId },
        select: { actions: true },
      });
      // Through the parser, as a read does: an invalid stored action is not there to update.
      const actions = parseMessageActions(row?.actions);
      const action = actions.find((item) => item.id === actionId);
      if (action?.status !== 'pending') {
        return null;
      }
      const updated: MessageAction = {
        ...action,
        status: outcome.status,
        error: outcome.status === 'failed' ? (outcome.error ?? null) : null,
      };
      await tx.assistantMessage.update({
        where: { id: messageId },
        data: {
          actions: actions.map((item) =>
            item.id === actionId ? updated : item
          ) as unknown as Prisma.InputJsonValue,
        },
      });
      return updated;
    });
  }

  async deleteForUser(shopId: string, userId: string, id: string): Promise<boolean> {
    const deleted = await this.database.assistantConversation.deleteMany({
      where: { id, shopId, userId },
    });
    return deleted.count > 0;
  }

  async recentMessages(
    shopId: string,
    conversationId: string,
    limit: number
  ): Promise<ConversationMessage[]> {
    const rows = await this.database.assistantMessage.findMany({
      where: { conversationId, shopId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit,
    });
    return rows.map(toMessage).reverse();
  }
}
