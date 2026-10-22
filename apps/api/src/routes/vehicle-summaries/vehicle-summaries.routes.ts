import { createRoute, type OpenAPIHono } from '@hono/zod-openapi';

import { createApiRouter } from '../../lib/create-api-router.js';
import { errorResponse, IdParamSchema } from '../../lib/shared-schemas.js';
import { requireAuth, type AuthEnv } from '../../middleware/require-auth.js';
import type { AuthService } from '../../services/auth.service.js';
import type { VehicleSummaryService } from '../../services/vehicle-summary.service.js';

import {
  AskVehicleSchema,
  MaybeVehicleSummaryResponseSchema,
  SummaryAudioResponseSchema,
  toVehicleAnswerDto,
  toVehicleSummaryDto,
  VehicleAnswerResponseSchema,
  VehicleSummaryResponseSchema,
} from './vehicle-summaries.schemas.js';

const tags = ['Vehicles'];
const security = [{ bearerAuth: [] }];

function defineRoutes(authenticated: ReturnType<typeof requireAuth>) {
  const getSummary = createRoute({
    method: 'get',
    path: '/{id}/summary',
    tags,
    security,
    middleware: [authenticated] as const,
    summary: "The assistant's last summary of the history, and whether it is still current",
    request: { params: IdParamSchema },
    responses: {
      200: {
        content: { 'application/json': { schema: MaybeVehicleSummaryResponseSchema } },
        description: 'The summary, or null if there is none yet',
      },
      404: errorResponse('Not found'),
    },
  });

  const summarize = createRoute({
    method: 'post',
    path: '/{id}/summary',
    tags,
    security,
    middleware: [authenticated] as const,
    summary: "Summarize the history with the shop's assistant; asks Claude only when it changed",
    request: { params: IdParamSchema },
    responses: {
      200: {
        content: { 'application/json': { schema: VehicleSummaryResponseSchema } },
        description: 'The current summary',
      },
      404: errorResponse('Not found'),
      409: errorResponse('No Claude key (AI_NOT_CONFIGURED) or no visits (NOTHING_TO_SUMMARIZE)'),
      422: errorResponse('Claude rejected the shop key'),
      502: errorResponse('Claude could not summarize'),
    },
  });

  const listen = createRoute({
    method: 'post',
    path: '/{id}/summary/audio',
    tags,
    security,
    middleware: [authenticated] as const,
    summary: "The current summary read aloud by the shop's voice provider; made once, then kept",
    request: { params: IdParamSchema },
    responses: {
      200: {
        content: { 'application/json': { schema: SummaryAudioResponseSchema } },
        description: 'A link to listen to it',
      },
      404: errorResponse('Not found'),
      409: errorResponse('No voice provider (SPEECH_NOT_CONFIGURED), or no summary possible'),
      422: errorResponse('A provider rejected the shop key'),
      502: errorResponse('A provider could not answer'),
      503: errorResponse('Photo storage is not configured'),
    },
  });

  const ask = createRoute({
    method: 'post',
    path: '/{id}/questions',
    tags,
    security,
    middleware: [authenticated] as const,
    summary: "Ask the shop's assistant about the history; the answer cites orders, nothing is kept",
    request: {
      params: IdParamSchema,
      body: { content: { 'application/json': { schema: AskVehicleSchema } }, required: true },
    },
    responses: {
      200: {
        content: { 'application/json': { schema: VehicleAnswerResponseSchema } },
        description: 'The answer',
      },
      400: errorResponse('Validation error'),
      404: errorResponse('Not found'),
      409: errorResponse('No Claude key (AI_NOT_CONFIGURED) or no visits (NOTHING_TO_SUMMARIZE)'),
      422: errorResponse('Claude rejected the shop key'),
      502: errorResponse('Claude could not answer (AI_ANSWER_FAILED)'),
    },
  });

  return { getSummary, summarize, listen, ask };
}

/** Mounted at /api/vehicles, next to the vehicle and history routes. */
export function createVehicleSummaryRoutes(
  summaries: VehicleSummaryService,
  authService: AuthService
): OpenAPIHono<AuthEnv> {
  const routes = createApiRouter<AuthEnv>();
  // Auth per route, not use('*'): this router shares /api/vehicles with the vehicle routes.
  const { getSummary, summarize, listen, ask } = defineRoutes(requireAuth(authService));

  routes.openapi(getSummary, async (c) => {
    const summary = await summaries.current(c.get('auth'), c.req.valid('param').id);
    return c.json(
      { success: true as const, data: summary ? toVehicleSummaryDto(summary) : null },
      200
    );
  });

  routes.openapi(summarize, async (c) => {
    const summary = await summaries.summarize(c.get('auth'), c.req.valid('param').id);
    return c.json({ success: true as const, data: toVehicleSummaryDto(summary) }, 200);
  });

  routes.openapi(listen, async (c) => {
    const audio = await summaries.listen(c.get('auth'), c.req.valid('param').id);
    return c.json({ success: true as const, data: audio }, 200);
  });

  routes.openapi(ask, async (c) => {
    const answer = await summaries.ask(
      c.get('auth'),
      c.req.valid('param').id,
      c.req.valid('json').question
    );
    return c.json({ success: true as const, data: toVehicleAnswerDto(answer) }, 200);
  });

  return routes;
}
