import { createRoute, type OpenAPIHono } from '@hono/zod-openapi';

import { isPortalLinkSource } from '../../domain/usage.js';
import { createApiRouter } from '../../lib/create-api-router.js';
import { PhotoListResponseSchema, toPhotoDto } from '../../lib/photo-schemas.js';
import { errorResponse, IdParamSchema } from '../../lib/shared-schemas.js';
import { requirePortalSession, type PortalEnv } from '../../middleware/require-portal-session.js';
import type { PortalAccessService } from '../../services/portal-access.service.js';
import type { PortalService } from '../../services/portal.service.js';

import {
  OpenSessionSchema,
  PortalOverviewResponseSchema,
  PortalSessionResponseSchema,
  PortalVehicleResponseSchema,
  RequestLinkResponseSchema,
  RequestLinkSchema,
  SignedOutResponseSchema,
  toPortalOverviewDto,
  toPortalSessionDto,
  toPortalVehicleDetailDto,
  VehicleCodeParamSchema,
  VehicleCodeSummaryResponseSchema,
} from './portal.schemas.js';

const tags = ['Customer portal'];
const security = [{ portalToken: [] }];

function defineRoutes(signedIn: ReturnType<typeof requirePortalSession>) {
  const describeVehicleCode = createRoute({
    method: 'get',
    path: '/vehicle-codes/{code}',
    tags,
    summary: 'What a QR sticker points to, shown before the customer signs in',
    request: { params: VehicleCodeParamSchema },
    responses: {
      200: {
        content: { 'application/json': { schema: VehicleCodeSummaryResponseSchema } },
        description: 'The shop and the vehicle',
      },
      404: errorResponse('No vehicle has that code'),
    },
  });

  const requestLink = createRoute({
    method: 'post',
    path: '/link-requests',
    tags,
    summary: 'Email a portal link to the vehicle owner, if the address matches theirs',
    description: 'Answers the same whether or not an email went out.',
    request: {
      body: { content: { 'application/json': { schema: RequestLinkSchema } }, required: true },
    },
    responses: {
      202: {
        content: { 'application/json': { schema: RequestLinkResponseSchema } },
        description: 'Accepted',
      },
    },
  });

  const openSession = createRoute({
    method: 'post',
    path: '/sessions',
    tags,
    summary: 'Exchange a portal link token for a session on this device',
    request: {
      body: { content: { 'application/json': { schema: OpenSessionSchema } }, required: true },
    },
    responses: {
      201: {
        content: { 'application/json': { schema: PortalSessionResponseSchema } },
        description: 'The session token, sent back in the X-Portal-Token header',
      },
      401: errorResponse('Link invalid or expired'),
    },
  });

  const signOut = createRoute({
    method: 'delete',
    path: '/sessions/current',
    tags,
    security,
    middleware: [signedIn] as const,
    summary: 'Sign out of the portal on this device',
    responses: {
      200: {
        content: { 'application/json': { schema: SignedOutResponseSchema } },
        description: 'Signed out',
      },
      401: errorResponse('Not signed in'),
    },
  });

  const getOverview = createRoute({
    method: 'get',
    path: '/me',
    tags,
    security,
    middleware: [signedIn] as const,
    summary: 'The customer, their shop and their vehicles with any visit in progress',
    responses: {
      200: {
        content: { 'application/json': { schema: PortalOverviewResponseSchema } },
        description: 'The overview',
      },
      401: errorResponse('Not signed in'),
    },
  });

  const getVehicle = createRoute({
    method: 'get',
    path: '/vehicles/{id}',
    tags,
    security,
    middleware: [signedIn] as const,
    summary: 'One of the customer vehicles with its visits and upcoming services',
    request: { params: IdParamSchema },
    responses: {
      200: {
        content: { 'application/json': { schema: PortalVehicleResponseSchema } },
        description: 'The vehicle',
      },
      401: errorResponse('Not signed in'),
      404: errorResponse('Not one of their vehicles'),
    },
  });

  const listOrderPhotos = createRoute({
    method: 'get',
    path: '/orders/{id}/photos',
    tags,
    security,
    middleware: [signedIn] as const,
    summary: 'Photos of one of the customer orders, each with a short-lived link',
    request: { params: IdParamSchema },
    responses: {
      200: {
        content: { 'application/json': { schema: PhotoListResponseSchema } },
        description: 'The photos',
      },
      401: errorResponse('Not signed in'),
      404: errorResponse('Not one of their orders'),
      503: errorResponse('Photo storage not configured'),
    },
  });

  const listVehiclePhotos = createRoute({
    method: 'get',
    path: '/vehicles/{id}/photos',
    tags,
    security,
    middleware: [signedIn] as const,
    summary: 'Photos of one of the customer vehicles, each with a short-lived link',
    request: { params: IdParamSchema },
    responses: {
      200: {
        content: { 'application/json': { schema: PhotoListResponseSchema } },
        description: 'The photos',
      },
      401: errorResponse('Not signed in'),
      404: errorResponse('Not one of their vehicles'),
      503: errorResponse('Photo storage not configured'),
    },
  });

  return {
    describeVehicleCode,
    requestLink,
    openSession,
    signOut,
    getOverview,
    getVehicle,
    listOrderPhotos,
    listVehiclePhotos,
  };
}

/** The customer portal. Customers sign in with links, never with the staff session. */
export function createPortalRoutes(
  portalAccess: PortalAccessService,
  portal: PortalService
): OpenAPIHono<PortalEnv> {
  const routes = createApiRouter<PortalEnv>();
  const defined = defineRoutes(requirePortalSession(portalAccess));

  routes.openapi(defined.describeVehicleCode, async (c) => {
    const summary = await portalAccess.describeVehicleCode(c.req.valid('param').code);
    return c.json({ success: true as const, data: summary }, 200);
  });

  routes.openapi(defined.requestLink, async (c) => {
    const { code, email } = c.req.valid('json');
    await portalAccess.requestLink(code, email);
    return c.json({ success: true as const, data: { requested: true as const } }, 202);
  });

  routes.openapi(defined.openSession, async (c) => {
    const { token, source } = c.req.valid('json');
    const session = await portalAccess.openSession(
      token,
      isPortalLinkSource(source) ? source : undefined
    );
    return c.json({ success: true as const, data: toPortalSessionDto(session) }, 201);
  });

  routes.openapi(defined.signOut, async (c) => {
    await portalAccess.signOut(c.get('portal'));
    return c.json({ success: true as const, data: { signedOut: true as const } }, 200);
  });

  routes.openapi(defined.getOverview, async (c) => {
    const overview = await portal.overview(c.get('portal'));
    return c.json({ success: true as const, data: toPortalOverviewDto(overview) }, 200);
  });

  routes.openapi(defined.getVehicle, async (c) => {
    const detail = await portal.vehicle(c.get('portal'), c.req.valid('param').id);
    return c.json({ success: true as const, data: toPortalVehicleDetailDto(detail) }, 200);
  });

  routes.openapi(defined.listOrderPhotos, async (c) => {
    const photos = await portal.orderPhotos(c.get('portal'), c.req.valid('param').id);
    return c.json({ success: true as const, data: photos.map(toPhotoDto) }, 200);
  });

  routes.openapi(defined.listVehiclePhotos, async (c) => {
    const photos = await portal.vehiclePhotos(c.get('portal'), c.req.valid('param').id);
    return c.json({ success: true as const, data: photos.map(toPhotoDto) }, 200);
  });

  return routes;
}
