import { createRoute, type OpenAPIHono } from '@hono/zod-openapi';

import { createApiRouter } from '../../lib/create-api-router.js';
import { errorResponse } from '../../lib/shared-schemas.js';
import { requireAuth, requireRole, type AuthEnv } from '../../middleware/require-auth.js';
import type { AssistantSettingsService } from '../../services/assistant-settings.service.js';
import type { AuthService } from '../../services/auth.service.js';
import type { IntakeDraftService } from '../../services/intake-draft.service.js';
import { toIntakeProposalDto } from '../intake-drafts/intake-drafts.schemas.js';

import {
  AssistantSettingsResponseSchema,
  toAssistantSettingsDto,
  TryAssistantResponseSchema,
  TryAssistantSchema,
  UpdateAssistantSettingsSchema,
} from './assistant.schemas.js';

const security = [{ bearerAuth: [] }];
const tags = ['Reception assistant'];

// The owner pays for the key and decides how the assistant works; everyone sees if it is on.
const canConfigure = requireRole('owner');

const jsonBody = <T>(schema: T) => ({
  content: { 'application/json': { schema } },
  required: true,
});

function defineRoutes(authenticated: ReturnType<typeof requireAuth>) {
  const getSettings = createRoute({
    method: 'get',
    path: '/settings',
    tags,
    security,
    middleware: [authenticated] as const,
    summary: "Whether the shop's assistant has a key, and what the owner told it",
    responses: {
      200: {
        content: { 'application/json': { schema: AssistantSettingsResponseSchema } },
        description: 'The settings',
      },
    },
  });

  const updateSettings = createRoute({
    method: 'put',
    path: '/settings',
    tags,
    security,
    middleware: [authenticated, canConfigure] as const,
    summary: "Load the shop's Claude key or change what the assistant is told",
    request: { body: jsonBody(UpdateAssistantSettingsSchema) },
    responses: {
      200: {
        content: { 'application/json': { schema: AssistantSettingsResponseSchema } },
        description: 'Saved',
      },
      400: errorResponse('Validation error'),
      403: errorResponse('Only the owner'),
      503: errorResponse('This server cannot store keys (AI_KEYS_UNAVAILABLE)'),
    },
  });

  const tryAssistant = createRoute({
    method: 'post',
    path: '/try',
    tags,
    security,
    middleware: [authenticated, canConfigure] as const,
    summary: 'Run the assistant on a sample reception; nothing is kept',
    request: { body: jsonBody(TryAssistantSchema) },
    responses: {
      200: {
        content: { 'application/json': { schema: TryAssistantResponseSchema } },
        description: 'What it would propose',
      },
      403: errorResponse('Only the owner'),
      409: errorResponse('No key loaded (AI_NOT_CONFIGURED)'),
      422: errorResponse('Claude rejected the shop key'),
      502: errorResponse('Claude could not prepare the draft'),
    },
  });

  return { getSettings, updateSettings, tryAssistant };
}

export function createAssistantRoutes(
  settings: AssistantSettingsService,
  drafts: IntakeDraftService,
  authService: AuthService
): OpenAPIHono<AuthEnv> {
  const routes = createApiRouter<AuthEnv>();
  const { getSettings, updateSettings, tryAssistant } = defineRoutes(requireAuth(authService));

  routes.openapi(getSettings, async (c) => {
    const current = await settings.get(c.get('auth').shopId);
    return c.json({ success: true as const, data: toAssistantSettingsDto(current) }, 200);
  });

  routes.openapi(updateSettings, async (c) => {
    const saved = await settings.update(c.get('auth').shopId, c.req.valid('json'));
    return c.json({ success: true as const, data: toAssistantSettingsDto(saved) }, 200);
  });

  routes.openapi(tryAssistant, async (c) => {
    const proposal = await drafts.preview(c.get('auth'), c.req.valid('json').text);
    return c.json({ success: true as const, data: toIntakeProposalDto(proposal) }, 200);
  });

  return routes;
}
