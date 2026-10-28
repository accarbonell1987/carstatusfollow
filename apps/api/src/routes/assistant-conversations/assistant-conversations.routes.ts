import { createRoute, type OpenAPIHono } from '@hono/zod-openapi';

import { createApiRouter } from '../../lib/create-api-router.js';
import { errorResponse, IdParamSchema } from '../../lib/shared-schemas.js';
import { requireAuth, requireRole, type AuthEnv } from '../../middleware/require-auth.js';
import type { AssistantChatService } from '../../services/assistant-chat.service.js';
import type { AuthService } from '../../services/auth.service.js';

import {
  ChatMessageInputSchema,
  ConversationListResponseSchema,
  ConversationResponseSchema,
  MessagesResponseSchema,
  toConversationDto,
  toMessageDto,
} from './assistant-conversations.schemas.js';

const tags = ['Shop assistant chat'];
const security = [{ bearerAuth: [] }];
const json = <T>(schema: T, description: string) => ({
  content: { 'application/json': { schema } },
  description,
});
const body = <T>(schema: T) => ({
  content: { 'application/json': { schema } },
  required: true,
});
const answerErrors = {
  400: errorResponse('Validation error'),
  404: errorResponse('Not a conversation of this person'),
  409: errorResponse('The shop has not loaded a key for the assistant (AI_NOT_CONFIGURED)'),
  422: errorResponse('The provider rejected the shop key'),
  502: errorResponse('The assistant could not answer (AI_CHAT_FAILED)'),
};

function defineRoutes(authenticated: ReturnType<typeof requireAuth>) {
  // Owner or front desk: the staff who can write records; the owner passes any role check.
  const canChat = requireRole('front_desk');
  const list = createRoute({
    method: 'get',
    path: '/',
    tags,
    security,
    middleware: [authenticated, canChat] as const,
    summary: "The signed-in person's own conversations with the assistant, latest first",
    responses: { 200: json(ConversationListResponseSchema, 'The conversations') },
  });
  const start = createRoute({
    method: 'post',
    path: '/',
    tags,
    security,
    middleware: [authenticated, canChat] as const,
    summary: 'Start a conversation with a first question; it is answered and kept',
    request: { body: body(ChatMessageInputSchema) },
    responses: {
      201: json(ConversationResponseSchema, 'The conversation and its two messages'),
      ...answerErrors,
    },
  });
  const get = createRoute({
    method: 'get',
    path: '/{id}',
    tags,
    security,
    middleware: [authenticated, canChat] as const,
    summary: 'A conversation with its messages, oldest first',
    request: { params: IdParamSchema },
    responses: {
      200: json(ConversationResponseSchema, 'The conversation'),
      404: errorResponse('Not found'),
    },
  });
  const send = createRoute({
    method: 'post',
    path: '/{id}/messages',
    tags,
    security,
    middleware: [authenticated, canChat] as const,
    summary: 'Ask a follow-up; the question and the answer are kept',
    request: { params: IdParamSchema, body: body(ChatMessageInputSchema) },
    responses: {
      200: json(MessagesResponseSchema, 'The question and the answer'),
      ...answerErrors,
    },
  });
  const remove = createRoute({
    method: 'delete',
    path: '/{id}',
    tags,
    security,
    middleware: [authenticated, canChat] as const,
    summary: 'Delete a conversation and its messages',
    request: { params: IdParamSchema },
    responses: { 204: { description: 'Deleted' }, 404: errorResponse('Not found') },
  });
  return { list, start, get, send, remove };
}

/** Mounted at /api/assistant/conversations. */
export function createAssistantConversationRoutes(
  chat: AssistantChatService,
  authService: AuthService
): OpenAPIHono<AuthEnv> {
  const routes = createApiRouter<AuthEnv>();
  const { list, start, get, send, remove } = defineRoutes(requireAuth(authService));

  routes.openapi(list, async (c) => {
    const conversations = await chat.list(c.get('auth'));
    return c.json({ success: true as const, data: conversations.map(toConversationDto) }, 200);
  });

  routes.openapi(start, async (c) => {
    const { conversation, messages } = await chat.start(c.get('auth'), c.req.valid('json').message);
    return c.json(
      {
        success: true as const,
        data: {
          conversation: toConversationDto(conversation),
          messages: messages.map(toMessageDto),
        },
      },
      201
    );
  });

  routes.openapi(get, async (c) => {
    const { messages, ...conversation } = await chat.get(c.get('auth'), c.req.valid('param').id);
    return c.json(
      {
        success: true as const,
        data: {
          conversation: toConversationDto(conversation),
          messages: messages.map(toMessageDto),
        },
      },
      200
    );
  });

  routes.openapi(send, async (c) => {
    const messages = await chat.send(
      c.get('auth'),
      c.req.valid('param').id,
      c.req.valid('json').message
    );
    return c.json({ success: true as const, data: { messages: messages.map(toMessageDto) } }, 200);
  });

  routes.openapi(remove, async (c) => {
    await chat.remove(c.get('auth'), c.req.valid('param').id);
    return c.body(null, 204);
  });

  return routes;
}
