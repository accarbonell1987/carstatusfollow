import { createRoute, type OpenAPIHono } from '@hono/zod-openapi';

import type { ModelImage } from '../../assistant/index.js';
import { MAX_INTAKE_PHOTOS } from '../../domain/intake-draft.js';
import { photoExtensions } from '../../domain/photo.js';
import { MAX_INTAKE_AUDIO_BYTES } from '../../domain/transcription.js';
import { PhotoTypeNotAllowedError } from '../../errors.js';
import { createApiRouter } from '../../lib/create-api-router.js';
import { photoUploadLimit } from '../../lib/create-photo-routes.js';
import { toFileList } from '../../lib/photo-schemas.js';
import { errorResponse } from '../../lib/shared-schemas.js';
import { requireAuth, requireRole, type AuthEnv } from '../../middleware/require-auth.js';
import type { AuthService } from '../../services/auth.service.js';
import type { IntakeDraftService } from '../../services/intake-draft.service.js';

import {
  CreateIntakeDraftSchema,
  IntakeDraftResponseSchema,
  toIntakeDraftDto,
} from './intake-drafts.schemas.js';
import { toVoiceNote } from './voice-note.js';

// Whoever opens orders receives the vehicles.
const canReceive = requireRole('front_desk');

function defineRoutes(authenticated: ReturnType<typeof requireAuth>) {
  const createDraft = createRoute({
    method: 'post',
    path: '/',
    tags: ['Reception assistant'],
    security: [{ bearerAuth: [] }],
    middleware: [
      authenticated,
      canReceive,
      photoUploadLimit(MAX_INTAKE_PHOTOS, MAX_INTAKE_AUDIO_BYTES),
    ] as const,
    summary: "Prepare a reception with the shop's assistant, from text, a voice note and photos",
    description:
      'Nothing is created: the draft prefills the open-order form, and opening the order with its id links both.',
    request: {
      body: {
        content: { 'multipart/form-data': { schema: CreateIntakeDraftSchema } },
        required: true,
      },
    },
    responses: {
      201: {
        content: { 'application/json': { schema: IntakeDraftResponseSchema } },
        description: 'The draft',
      },
      400: errorResponse(
        'No text, voice note or photos, too many photos, or a form state or answers that are not JSON of the expected shape'
      ),
      403: errorResponse('Role not allowed'),
      404: errorResponse('Vehicle not found'),
      409: errorResponse(
        'The shop has not loaded its Claude key (AI_NOT_CONFIGURED) or set up voice notes (TRANSCRIPTION_NOT_CONFIGURED)'
      ),
      413: errorResponse('Files too large'),
      415: errorResponse(
        'A photo is not a JPEG, PNG or WebP image, or the voice note is not audio'
      ),
      422: errorResponse('Claude or the transcription provider rejected the shop key'),
      502: errorResponse(
        'Claude could not prepare the draft, or the voice note was not transcribed'
      ),
    },
  });
  return { createDraft };
}

export function createIntakeDraftRoutes(
  drafts: IntakeDraftService,
  authService: AuthService
): OpenAPIHono<AuthEnv> {
  const routes = createApiRouter<AuthEnv>();
  const { createDraft } = defineRoutes(requireAuth(authService));

  routes.openapi(createDraft, async (c) => {
    const form = c.req.valid('form');
    const draft = await drafts.create(c.get('auth'), {
      text: form.text ?? '',
      vehicleId: form.vehicleId ?? null,
      photos: await Promise.all(toFileList(form.photos).map(toIntakeImage)),
      audio: form.audio ? await toVoiceNote(form.audio) : null,
      formState: form.formState,
      answers: form.answers,
    });
    return c.json({ success: true as const, data: toIntakeDraftDto(draft) }, 201);
  });

  return routes;
}

async function toIntakeImage(file: File): Promise<ModelImage> {
  if (!(file.type in photoExtensions)) {
    throw new PhotoTypeNotAllowedError(file.type);
  }
  return { data: new Uint8Array(await file.arrayBuffer()), contentType: file.type };
}
