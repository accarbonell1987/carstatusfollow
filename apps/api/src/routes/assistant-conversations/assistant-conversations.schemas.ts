import { z } from '@hono/zod-openapi';

import { MAX_CHAT_MESSAGE_LENGTH } from '../../domain/assistant-chat.js';
import type { Conversation, ConversationMessage } from '../../domain/assistant-conversation.js';

export const ChatMessageInputSchema = z
  .object({ message: z.string().trim().min(1).max(MAX_CHAT_MESSAGE_LENGTH) })
  .openapi('AssistantChatMessageInput');

const ConversationSchema = z
  .object({ id: z.string(), title: z.string().nullable(), updatedAt: z.string().datetime() })
  .openapi('AssistantConversation');

const MessageSchema = z
  .object({
    id: z.string(),
    role: z.enum(['user', 'assistant']),
    content: z.string(),
    links: z.array(
      z.object({
        kind: z.enum(['order', 'vehicle', 'customer']),
        id: z.string(),
        label: z.string(),
      })
    ),
    createdAt: z.string().datetime(),
  })
  .openapi('AssistantChatMessage');

const ok = <T extends z.ZodTypeAny>(data: T) => z.object({ success: z.literal(true), data });

export const ConversationListResponseSchema = ok(z.array(ConversationSchema));
export const ConversationResponseSchema = ok(
  z.object({ conversation: ConversationSchema, messages: z.array(MessageSchema) })
);
export const MessagesResponseSchema = ok(z.object({ messages: z.array(MessageSchema) }));

export const toConversationDto = ({
  id,
  title,
  updatedAt,
}: Conversation): z.infer<typeof ConversationSchema> => ({
  id,
  title,
  updatedAt: updatedAt.toISOString(),
});

export const toMessageDto = ({
  id,
  role,
  content,
  links,
  createdAt,
}: ConversationMessage): z.infer<typeof MessageSchema> => ({
  id,
  role,
  content,
  links,
  createdAt: createdAt.toISOString(),
});
