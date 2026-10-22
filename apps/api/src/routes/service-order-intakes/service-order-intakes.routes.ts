import { createRoute, type OpenAPIHono } from '@hono/zod-openapi';

import { createApiRouter } from '../../lib/create-api-router.js';
import { errorResponse, IdParamSchema } from '../../lib/shared-schemas.js';
import { requireAuth, requireRole, type AuthEnv } from '../../middleware/require-auth.js';
import type { AuthService } from '../../services/auth.service.js';
import type { ServiceOrderIntakeService } from '../../services/service-order-intake.service.js';

import {
  IntakeInputSchema,
  IntakeResponseSchema,
  toIntakeDto,
  VoiceNoteResponseSchema,
} from './service-order-intakes.schemas.js';

const security = [{ bearerAuth: [] }];
const tags = ['Service orders'];

// The service advisor receives the vehicle. Owners pass every check.
const canWrite = requireRole('front_desk');

const intakeResponse = (description: string) => ({
  content: { 'application/json': { schema: IntakeResponseSchema } },
  description,
});

const getIntake = createRoute({
  method: 'get',
  path: '/{id}/intake',
  tags,
  security,
  summary: 'What the shop wrote down when the vehicle came in; null if nothing yet',
  request: { params: IdParamSchema },
  responses: { 200: intakeResponse('The reception record'), 404: errorResponse('Not found') },
});

const saveIntake = createRoute({
  method: 'put',
  path: '/{id}/intake',
  tags,
  security,
  middleware: [canWrite] as const,
  summary: 'Write down or replace the reception record',
  request: {
    params: IdParamSchema,
    body: { content: { 'application/json': { schema: IntakeInputSchema } }, required: true },
  },
  responses: {
    200: intakeResponse('Saved'),
    400: errorResponse('Validation error'),
    403: errorResponse('Role not allowed'),
    404: errorResponse('Not found'),
  },
});

const getVoiceNote = createRoute({
  method: 'get',
  path: '/{id}/intake/voice-note',
  tags,
  security,
  summary: 'The voice note the order was received with; null without one or once it expired',
  request: { params: IdParamSchema },
  responses: {
    200: {
      content: { 'application/json': { schema: VoiceNoteResponseSchema } },
      description: 'A link to listen to it',
    },
    404: errorResponse('Not found'),
    503: errorResponse('Photo storage is not configured'),
  },
});

/** The reception record of an order. Mounted at /api/service-orders. */
export function createServiceOrderIntakeRoutes(
  intakes: ServiceOrderIntakeService,
  authService: AuthService
): OpenAPIHono<AuthEnv> {
  const routes = createApiRouter<AuthEnv>();

  routes.use('*', requireAuth(authService));

  routes.openapi(getIntake, async (c) => {
    const intake = await intakes.get(c.get('auth').shopId, c.req.valid('param').id);
    return c.json({ success: true as const, data: toIntakeDto(intake) }, 200);
  });

  routes.openapi(saveIntake, async (c) => {
    const { shopId, userId } = c.get('auth');
    const intake = await intakes.save(shopId, c.req.valid('param').id, c.req.valid('json'), userId);
    return c.json({ success: true as const, data: toIntakeDto(intake) }, 200);
  });

  routes.openapi(getVoiceNote, async (c) => {
    const voiceNote = await intakes.voiceNote(c.get('auth').shopId, c.req.valid('param').id);
    return c.json({ success: true as const, data: voiceNote }, 200);
  });

  return routes;
}
