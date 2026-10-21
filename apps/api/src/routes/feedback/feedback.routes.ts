import { createRoute, type OpenAPIHono } from '@hono/zod-openapi';
import type { MiddlewareHandler } from 'hono';

import { createApiRouter } from '../../lib/create-api-router.js';
import { photoUploadLimit, toPhotoUpload } from '../../lib/create-photo-routes.js';
import { errorResponse } from '../../lib/shared-schemas.js';
import { requireAuth, type AuthEnv } from '../../middleware/require-auth.js';
import { requirePortalSession, type PortalEnv } from '../../middleware/require-portal-session.js';
import type { AuthService } from '../../services/auth.service.js';
import type { FeedbackService } from '../../services/feedback.service.js';
import type { PortalAccessService } from '../../services/portal-access.service.js';

import {
  FeedbackReceiptResponseSchema,
  SubmitFeedbackSchema,
  toFeedbackInput,
  toFeedbackReceiptDto,
} from './feedback.schemas.js';

/** `session` goes in the route's middleware, not routes.use, so the handler's context is typed. */
function defineSubmitRoute<
  Session extends MiddlewareHandler<AuthEnv> | MiddlewareHandler<PortalEnv>,
>(tag: string, security: Record<string, string[]>[], session: Session) {
  return createRoute({
    method: 'post',
    path: '/',
    tags: [tag],
    security,
    middleware: [session, photoUploadLimit(1)] as const,
    summary: 'Tell the people behind CarStatus about a problem, an idea or something liked',
    request: {
      body: {
        content: { 'multipart/form-data': { schema: SubmitFeedbackSchema } },
        required: true,
      },
    },
    responses: {
      201: {
        content: { 'application/json': { schema: FeedbackReceiptResponseSchema } },
        description: 'Received',
      },
      400: errorResponse('Validation error'),
      401: errorResponse('Not signed in'),
      413: errorResponse('Screenshot too large'),
      415: errorResponse('Screenshot not a JPEG, PNG or WebP image'),
      503: errorResponse('Photo storage not configured, with a screenshot'),
    },
  });
}

/** Anyone on the staff may send one, mechanics included: they are the ones on the floor. */
export function createFeedbackRoutes(
  feedbackService: FeedbackService,
  authService: AuthService
): OpenAPIHono<AuthEnv> {
  const routes = createApiRouter<AuthEnv>();
  const submit = defineSubmitRoute('Feedback', [{ bearerAuth: [] }], requireAuth(authService));

  routes.openapi(submit, async (c) => {
    const auth = c.get('auth');
    const form = c.req.valid('form');
    const photo = form.file ? await toPhotoUpload(form.file, auth.userId) : null;
    const feedback = await feedbackService.submitFromStaff(
      auth,
      toFeedbackInput(form, c.req.header('user-agent')),
      photo
    );
    return c.json({ success: true as const, data: toFeedbackReceiptDto(feedback) }, 201);
  });

  return routes;
}

/** The same form from the customer portal, signed in with a portal session. */
export function createPortalFeedbackRoutes(
  feedbackService: FeedbackService,
  portalAccess: PortalAccessService
): OpenAPIHono<PortalEnv> {
  const routes = createApiRouter<PortalEnv>();
  const submit = defineSubmitRoute(
    'Customer portal',
    [{ portalToken: [] }],
    requirePortalSession(portalAccess)
  );

  routes.openapi(submit, async (c) => {
    const portal = c.get('portal');
    const form = c.req.valid('form');
    const photo = form.file ? await toPhotoUpload(form.file, portal.customerId) : null;
    const feedback = await feedbackService.submitFromCustomer(
      portal,
      toFeedbackInput(form, c.req.header('user-agent')),
      photo
    );
    return c.json({ success: true as const, data: toFeedbackReceiptDto(feedback) }, 201);
  });

  return routes;
}
