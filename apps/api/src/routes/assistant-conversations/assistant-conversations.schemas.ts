import { z } from '@hono/zod-openapi';

import { MAX_CHAT_MESSAGE_LENGTH } from '../../domain/assistant-chat.js';
import type {
  Conversation,
  ConversationMessage,
  MessageAction,
} from '../../domain/assistant-conversation.js';

export const ChatMessageInputSchema = z
  .object({ message: z.string().trim().min(1).max(MAX_CHAT_MESSAGE_LENGTH) })
  .openapi('AssistantChatMessageInput');

const ConversationSchema = z
  .object({ id: z.string(), title: z.string().nullable(), updatedAt: z.string().datetime() })
  .openapi('AssistantConversation');

const ActionSchema = z
  .object({
    id: z.string(),
    kind: z.enum(['order_status', 'log_note', 'appointment_confirmation', 'appointment_decline']),
    status: z.enum(['pending', 'done', 'dismissed', 'failed']),
    summary: z.string(),
    detail: z.string().nullable(),
    target: z.object({
      orderId: z.string().optional(),
      orderNumber: z.number().int().optional(),
      appointmentId: z.string().optional(),
    }),
    payload: z.object({
      status: z
        .enum(['received', 'in_progress', 'waiting_parts', 'finished', 'delivered', 'cancelled'])
        .optional(),
      text: z.string().optional(),
      scheduledAt: z.string().optional(),
      message: z.string().nullable().optional(),
    }),
    error: z.string().nullable(),
  })
  .openapi('AssistantChatAction');

/** How the person's click is recorded: the web already ran the action, or chose not to. */
export const ActionOutcomeInputSchema = z
  .object({
    status: z.enum(['done', 'dismissed', 'failed']),
    error: z.string().trim().max(300).optional(),
  })
  .openapi('AssistantChatActionOutcome');

export const ActionParamsSchema = z.object({
  id: z
    .string()
    .min(1)
    .openapi({ param: { name: 'id', in: 'path' } }),
  messageId: z
    .string()
    .min(1)
    .openapi({ param: { name: 'messageId', in: 'path' } }),
  actionId: z
    .string()
    .min(1)
    .openapi({ param: { name: 'actionId', in: 'path' } }),
});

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
    actions: z.array(ActionSchema),
    createdAt: z.string().datetime(),
  })
  .openapi('AssistantChatMessage');

const ok = <T extends z.ZodTypeAny>(data: T) => z.object({ success: z.literal(true), data });

export const ConversationListResponseSchema = ok(z.array(ConversationSchema));
export const ConversationResponseSchema = ok(
  z.object({ conversation: ConversationSchema, messages: z.array(MessageSchema) })
);
export const ActionResponseSchema = ok(ActionSchema);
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
  actions,
  createdAt,
}: ConversationMessage): z.infer<typeof MessageSchema> => ({
  id,
  role,
  content,
  links,
  actions: actions.map(toActionDto),
  createdAt: createdAt.toISOString(),
});

export const toActionDto = (action: MessageAction): z.infer<typeof ActionSchema> => action;
