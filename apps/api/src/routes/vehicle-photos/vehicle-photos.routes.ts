import type { OpenAPIHono } from '@hono/zod-openapi';

import { createPhotoRoutes } from '../../lib/create-photo-routes.js';
import type { AuthEnv } from '../../middleware/require-auth.js';
import type { AuthService } from '../../services/auth.service.js';
import type { VehiclePhotoService } from '../../services/vehicle-photo.service.js';

/** Photos of the vehicle itself, under /api/vehicles/{id}/photos. */
export function createVehiclePhotoRoutes(
  photoService: VehiclePhotoService,
  authService: AuthService
): OpenAPIHono<AuthEnv> {
  return createPhotoRoutes(photoService, authService, {
    tag: 'Vehicle photos',
    owner: 'vehicle',
    removeConflict: 'It is the last photo of the vehicle (LAST_VEHICLE_PHOTO)',
  });
}
