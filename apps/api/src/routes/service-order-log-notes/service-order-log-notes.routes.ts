import { createRoute, type OpenAPIHono } from '@hono/zod-openapi';

import { createApiRouter } from '../../lib/create-api-router.js';
import { DeletedResponseSchema, errorResponse, IdParamSchema } from '../../lib/shared-schemas.js';
import { requireAuth, requireRole, type AuthEnv } from '../../middleware/require-auth.js';
import type { AuthService } from '../../services/auth.service.js';
import type { ServiceOrderLogNoteService } from '../../services/service-order-log-note.service.js';

import {
  LogNoteInputSchema,
  LogNoteListResponseSchema,
  LogNoteParamsSchema,
  LogNoteResponseSchema,
  toLogNoteDto,
} from './service-order-log-notes.schemas.js';

const security = [{ bearerAuth: [] }];
const tags = ['Service orders'];

// Whoever works the order writes in its log. Owners pass every check.
const canWrite = requireRole('front_desk');

const noteResponse = (description: string) => ({
  content: { 'application/json': { schema: LogNoteResponseSchema } },
  description,
});

const writeErrors = {
  400: errorResponse('Validation error'),
  403: errorResponse('Role not allowed, or someone else’s note'),
  404: errorResponse('Not found'),
  409: errorResponse('The order is delivered or cancelled'),
};

const listNotes = createRoute({
  method: 'get',
  path: '/{id}/log-notes',
  tags,
  security,
  summary: 'The notes people left in the order’s log, oldest first',
  request: { params: IdParamSchema },
  responses: {
    200: {
      content: { 'application/json': { schema: LogNoteListResponseSchema } },
      description: 'The notes',
    },
    404: errorResponse('Not found'),
  },
});

const addNote = createRoute({
  method: 'post',
  path: '/{id}/log-notes',
  tags,
  security,
  middleware: [canWrite] as const,
  summary: 'Leave a note in the order’s log, signed by who writes it',
  request: {
    params: IdParamSchema,
    body: { content: { 'application/json': { schema: LogNoteInputSchema } }, required: true },
  },
  responses: { 201: noteResponse('Added'), ...writeErrors },
});

const editNote = createRoute({
  method: 'put',
  path: '/{id}/log-notes/{noteId}',
  tags,
  security,
  middleware: [canWrite] as const,
  summary: 'Change a note; only its author or an owner can',
  request: {
    params: LogNoteParamsSchema,
    body: { content: { 'application/json': { schema: LogNoteInputSchema } }, required: true },
  },
  responses: { 200: noteResponse('Changed'), ...writeErrors },
});

const deleteNote = createRoute({
  method: 'delete',
  path: '/{id}/log-notes/{noteId}',
  tags,
  security,
  middleware: [canWrite] as const,
  summary: 'Delete a note; only its author or an owner can',
  request: { params: LogNoteParamsSchema },
  responses: {
    200: {
      content: { 'application/json': { schema: DeletedResponseSchema } },
      description: 'Deleted',
    },
    ...writeErrors,
  },
});

/** The hand-written notes of an order's log. Mounted at /api/service-orders. */
export function createServiceOrderLogNoteRoutes(
  notes: ServiceOrderLogNoteService,
  authService: AuthService
): OpenAPIHono<AuthEnv> {
  const routes = createApiRouter<AuthEnv>();

  routes.use('*', requireAuth(authService));

  routes.openapi(listNotes, async (c) => {
    const list = await notes.list(c.get('auth').shopId, c.req.valid('param').id);
    return c.json({ success: true as const, data: list.map(toLogNoteDto) }, 200);
  });

  routes.openapi(addNote, async (c) => {
    const { shopId, userId, role } = c.get('auth');
    const note = await notes.add(shopId, c.req.valid('param').id, c.req.valid('json').text, {
      userId,
      role,
    });
    return c.json({ success: true as const, data: toLogNoteDto(note) }, 201);
  });

  routes.openapi(editNote, async (c) => {
    const { shopId, userId, role } = c.get('auth');
    const { id, noteId } = c.req.valid('param');
    const note = await notes.edit(shopId, id, noteId, c.req.valid('json').text, { userId, role });
    return c.json({ success: true as const, data: toLogNoteDto(note) }, 200);
  });

  routes.openapi(deleteNote, async (c) => {
    const { shopId, userId, role } = c.get('auth');
    const { id, noteId } = c.req.valid('param');
    await notes.remove(shopId, id, noteId, { userId, role });
    return c.json({ success: true as const, data: { deleted: true as const } }, 200);
  });

  return routes;
}
