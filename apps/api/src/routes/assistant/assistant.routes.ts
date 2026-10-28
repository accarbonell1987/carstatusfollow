import { createRoute, type OpenAPIHono } from '@hono/zod-openapi';

import { MAX_INTAKE_AUDIO_BYTES } from '../../domain/transcription.js';
import { createApiRouter } from '../../lib/create-api-router.js';
import { photoUploadLimit } from '../../lib/create-photo-routes.js';
import { errorResponse } from '../../lib/shared-schemas.js';
import { requireAuth, requireRole, type AuthEnv } from '../../middleware/require-auth.js';
import type { AssistantSettingsService } from '../../services/assistant-settings.service.js';
import type { AuthService } from '../../services/auth.service.js';
import type { DictationService } from '../../services/dictation.service.js';
import type { IntakeDraftService } from '../../services/intake-draft.service.js';
import type { IntakeLearningService } from '../../services/intake-learning.service.js';
import { toIntakeProposalDto } from '../intake-drafts/intake-drafts.schemas.js';
import { toVoiceNote } from '../intake-drafts/voice-note.js';

import {
  AssistantSettingsResponseSchema,
  DiagnosisDictationResponseSchema,
  DiagnosisDictationSchema,
  DictationParamsSchema,
  AssistantUsageQuerySchema,
  AssistantUsageResponseSchema,
  toAssistantSettingsDto,
  toAssistantUsageDto,
  toDiagnosisSuggestionDto,
  TryAssistantResponseSchema,
  TryAssistantSchema,
  TranscribeSchema,
  TranscribeResponseSchema,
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
      400: errorResponse(
        'Validation error, or a key with characters a key cannot have (AI_KEY_MALFORMED)'
      ),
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

  const transcribe = createRoute({
    method: 'post',
    path: '/transcribe',
    tags,
    security,
    middleware: [authenticated, photoUploadLimit(0, MAX_INTAKE_AUDIO_BYTES)] as const,
    summary: "Turn a dictation into text with the shop's provider; nothing is kept",
    description:
      "Every microphone in the shop's screens uses it when the owner set a provider: the " +
      "browser's own dictation fails inside the hub's frame on some browsers.",
    request: {
      body: {
        content: { 'multipart/form-data': { schema: TranscribeSchema } },
        required: true,
      },
    },
    responses: {
      200: {
        content: { 'application/json': { schema: TranscribeResponseSchema } },
        description: 'What the provider heard',
      },
      400: errorResponse('The profile is not one of the dictation profiles'),
      409: errorResponse('No provider or key (TRANSCRIPTION_NOT_CONFIGURED)'),
      415: errorResponse('Not audio the providers read'),
      422: errorResponse('The provider rejected the shop key'),
      502: errorResponse('The provider could not transcribe it'),
    },
  });

  // Any signed-in role: they are the same ones that can save an order's diagnosis.
  const dictate = createRoute({
    method: 'post',
    path: '/dictation/{profile}',
    tags,
    security,
    middleware: [authenticated] as const,
    summary: "Complete a view from a dictation with the shop's assistant; nothing is saved",
    description:
      'The assistant reads what the view already holds (for a diagnosis, the order, its vehicle ' +
      "and history) and proposes what to write. The person confirms and saves with the view's " +
      'own endpoints. Every run counts in the shop usage.',
    request: { params: DictationParamsSchema, body: jsonBody(DiagnosisDictationSchema) },
    responses: {
      200: {
        content: { 'application/json': { schema: DiagnosisDictationResponseSchema } },
        description: 'What the assistant proposes',
      },
      400: errorResponse('Validation error, or a profile this route does not serve'),
      401: errorResponse('Not signed in'),
      403: errorResponse('Role not allowed'),
      404: errorResponse("The order is not in this shop's records"),
      409: errorResponse('No key loaded (AI_NOT_CONFIGURED)'),
      422: errorResponse('Claude rejected the shop key or it has no credit'),
      502: errorResponse(
        'Claude could not complete it (AI_DICTATION_FAILED) or rejected the request (AI_REQUEST_INVALID)'
      ),
    },
  });

  const getUsage = createRoute({
    method: 'get',
    path: '/usage',
    tags,
    security,
    middleware: [authenticated, canConfigure] as const,
    summary: 'What the assistant did for the shop: receptions, what people corrected, tokens',
    request: { query: AssistantUsageQuerySchema },
    responses: {
      200: {
        content: { 'application/json': { schema: AssistantUsageResponseSchema } },
        description: 'The usage',
      },
      403: errorResponse('Only the owner'),
    },
  });

  return {
    getSettings,
    updateSettings,
    tryAssistant,
    transcribe,
    dictate,
    getUsage,
  };
}

export function createAssistantRoutes(
  settings: AssistantSettingsService,
  drafts: IntakeDraftService,
  learning: Pick<IntakeLearningService, 'usage'>,
  dictation: DictationService,
  authService: AuthService
): OpenAPIHono<AuthEnv> {
  const routes = createApiRouter<AuthEnv>();
  const { getSettings, updateSettings, tryAssistant, transcribe, dictate, getUsage } = defineRoutes(
    requireAuth(authService)
  );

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

  routes.openapi(transcribe, async (c) => {
    const form = c.req.valid('form');
    const audio = await toVoiceNote(form.audio);
    const text = await drafts.transcribeSample(c.get('auth'), audio, form.profile ?? null);
    return c.json({ success: true as const, data: { text } }, 200);
  });

  routes.openapi(dictate, async (c) => {
    const { profile } = c.req.valid('param');
    const suggestion = await dictation.run(c.get('auth'), profile, c.req.valid('json'));
    return c.json({ success: true as const, data: toDiagnosisSuggestionDto(suggestion) }, 200);
  });

  routes.openapi(getUsage, async (c) => {
    const usage = await learning.usage(c.get('auth').shopId, c.req.valid('query').days);
    return c.json({ success: true as const, data: toAssistantUsageDto(usage) }, 200);
  });

  return routes;
}
