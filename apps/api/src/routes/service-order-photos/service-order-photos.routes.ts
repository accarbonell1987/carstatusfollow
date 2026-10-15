import type { OpenAPIHono } from '@hono/zod-openapi';

import { createPhotoRoutes } from '../../lib/create-photo-routes.js';
import type { AuthEnv } from '../../middleware/require-auth.js';
import type { AuthService } from '../../services/auth.service.js';
import type { ServiceOrderPhotoService } from '../../services/service-order-photo.service.js';

/** Photos of the job, under /api/service-orders/{id}/photos. */
export function createServiceOrderPhotoRoutes(
  photoService: ServiceOrderPhotoService,
  authService: AuthService
): OpenAPIHono<AuthEnv> {
  return createPhotoRoutes(photoService, authService, {
    tag: 'Service order photos',
    owner: 'order',
  });
}
