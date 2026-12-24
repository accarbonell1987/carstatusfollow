import { createRoute, type OpenAPIHono } from '@hono/zod-openapi';

import { createApiRouter } from '../../lib/create-api-router.js';
import {
  DeletedResponseSchema,
  errorResponse,
  IdParamSchema,
  PageQuerySchema,
} from '../../lib/shared-schemas.js';
import { requireAuth, requireRole, type AuthEnv } from '../../middleware/require-auth.js';
import type { AuthService } from '../../services/auth.service.js';
import type { PartService } from '../../services/part.service.js';

import {
  ApplyPartPriceChangeSchema,
  CreatePartSchema,
  PartBrandsResponseSchema,
  PartPageResponseSchema,
  PartPriceChangePreviewResponseSchema,
  PartPriceChangeResponseSchema,
  PartPriceChangeStatusResponseSchema,
  PartResponseSchema,
  PreviewPartPriceChangeSchema,
  PriceChangeParamSchema,
  toPartChanges,
  toPartDto,
  toPartInput,
  UpdatePartSchema,
} from './parts.schemas.js';

const security = [{ bearerAuth: [] }];
const tags = ['Parts'];

// Prices are the owner's call; the rest of the staff reads the catalog.
const canWrite = requireRole('owner');
// The front desk may add a missing entry while filling an order; changing or deleting one
// stays with the owner.
const canCreate = requireRole('owner', 'front_desk');

const listResponses = {
  200: {
    content: { 'application/json': { schema: PartPageResponseSchema } },
    description: 'A page of parts',
  },
  401: errorResponse('Not signed in'),
};

const listParts = createRoute({
  method: 'get',
  path: '/',
  tags,
  security,
  summary: 'List parts, searching name, code or brand',
  request: { query: PageQuerySchema },
  responses: listResponses,
});

// `/filter` is the path @core/core's CrudService.filter() calls.
const filterParts = createRoute({ ...listParts, path: '/filter' });

// Registered before `/{id}`, which would take "brands" for a part.
const listPartBrands = createRoute({
  method: 'get',
  path: '/brands',
  tags,
  security,
  summary: 'The brands the parts have, once each',
  responses: {
    200: {
      content: { 'application/json': { schema: PartBrandsResponseSchema } },
      description: 'The brands, by name',
    },
    401: errorResponse('Not signed in'),
  },
});

const previewPriceChange = createRoute({
  method: 'post',
  path: '/price-changes/preview',
  tags,
  security,
  middleware: [canWrite] as const,
  summary: 'What raising or lowering prices by a percentage would do; writes nothing',
  request: {
    body: {
      content: { 'application/json': { schema: PreviewPartPriceChangeSchema } },
      required: true,
    },
  },
  responses: {
    200: {
      content: { 'application/json': { schema: PartPriceChangePreviewResponseSchema } },
      description: 'How many prices change, with examples',
    },
    400: errorResponse('Invalid percentage, or a price past the limit'),
    403: errorResponse('Role not allowed'),
  },
});

const applyPriceChange = createRoute({
  method: 'post',
  path: '/price-changes',
  tags,
  security,
  middleware: [canWrite] as const,
  summary: 'Apply a previewed price change, to every part in it or to none',
  request: {
    body: {
      content: { 'application/json': { schema: ApplyPartPriceChangeSchema } },
      required: true,
    },
  },
  responses: {
    200: {
      content: { 'application/json': { schema: PartPriceChangeResponseSchema } },
      description: 'Applied, now or by an earlier request with the same token',
    },
    400: errorResponse('Invalid percentage, or a price past the limit'),
    403: errorResponse('Role not allowed'),
    409: errorResponse('Prices changed since the preview'),
  },
});

const getPriceChange = createRoute({
  method: 'get',
  path: '/price-changes/{previewToken}',
  tags,
  security,
  middleware: [canWrite] as const,
  summary: 'Whether a previewed price change was applied, for when its answer was lost',
  request: { params: PriceChangeParamSchema },
  responses: {
    200: {
      content: { 'application/json': { schema: PartPriceChangeStatusResponseSchema } },
      description: 'How many prices it changed, or null',
    },
    403: errorResponse('Role not allowed'),
  },
});

const getPart = createRoute({
  method: 'get',
  path: '/{id}',
  tags,
  security,
  summary: 'Get a part',
  request: { params: IdParamSchema },
  responses: {
    200: {
      content: { 'application/json': { schema: PartResponseSchema } },
      description: 'The part',
    },
    404: errorResponse('Not found'),
  },
});

const createPart = createRoute({
  method: 'post',
  path: '/',
  tags,
  security,
  middleware: [canCreate] as const,
  summary: 'Create a part',
  request: {
    body: { content: { 'application/json': { schema: CreatePartSchema } }, required: true },
  },
  responses: {
    201: {
      content: { 'application/json': { schema: PartResponseSchema } },
      description: 'Created',
    },
    400: errorResponse('Validation error'),
    403: errorResponse('Role not allowed'),
    409: errorResponse('Code already used'),
  },
});

const updatePart = createRoute({
  method: 'put',
  path: '/{id}',
  tags,
  security,
  middleware: [canWrite] as const,
  summary: 'Update a part; omitted fields keep their value',
  request: {
    params: IdParamSchema,
    body: { content: { 'application/json': { schema: UpdatePartSchema } }, required: true },
  },
  responses: {
    200: {
      content: { 'application/json': { schema: PartResponseSchema } },
      description: 'Updated',
    },
    403: errorResponse('Role not allowed'),
    404: errorResponse('Not found'),
    409: errorResponse('Code already used'),
  },
});

const deletePart = createRoute({
  method: 'delete',
  path: '/{id}',
  tags,
  security,
  middleware: [canWrite] as const,
  summary: 'Delete a part',
  request: { params: IdParamSchema },
  responses: {
    200: {
      content: { 'application/json': { schema: DeletedResponseSchema } },
      description: 'Deleted',
    },
    403: errorResponse('Role not allowed'),
    404: errorResponse('Not found'),
  },
});

export function createPartRoutes(
  partService: PartService,
  authService: AuthService
): OpenAPIHono<AuthEnv> {
  const routes = createApiRouter<AuthEnv>();

  routes.use('*', requireAuth(authService));

  const list: Parameters<typeof routes.openapi<typeof listParts>>[1] = async (c) => {
    const page = await partService.list(c.get('auth').shopId, c.req.valid('query'));
    return c.json(
      { success: true as const, data: { ...page, data: page.data.map(toPartDto) } },
      200
    );
  };
  routes.openapi(listParts, list);
  routes.openapi(filterParts, list);

  routes.openapi(listPartBrands, async (c) => {
    const brands = await partService.listBrands(c.get('auth').shopId);
    return c.json({ success: true as const, data: brands }, 200);
  });

  routes.openapi(previewPriceChange, async (c) => {
    const preview = await partService.previewPriceChange(c.get('auth').shopId, c.req.valid('json'));
    return c.json({ success: true as const, data: preview }, 200);
  });

  routes.openapi(applyPriceChange, async (c) => {
    const { previewToken, ...request } = c.req.valid('json');
    const result = await partService.applyPriceChange(c.get('auth').shopId, request, previewToken);
    return c.json({ success: true as const, data: result }, 200);
  });

  routes.openapi(getPriceChange, async (c) => {
    const { previewToken } = c.req.valid('param');
    const status = await partService.findPriceChange(c.get('auth').shopId, previewToken);
    return c.json({ success: true as const, data: status }, 200);
  });

  routes.openapi(getPart, async (c) => {
    const part = await partService.get(c.get('auth').shopId, c.req.valid('param').id);
    return c.json({ success: true as const, data: toPartDto(part) }, 200);
  });

  routes.openapi(createPart, async (c) => {
    const part = await partService.create(c.get('auth').shopId, toPartInput(c.req.valid('json')));
    return c.json({ success: true as const, data: toPartDto(part) }, 201);
  });

  routes.openapi(updatePart, async (c) => {
    const part = await partService.update(
      c.get('auth').shopId,
      c.req.valid('param').id,
      toPartChanges(c.req.valid('json'))
    );
    return c.json({ success: true as const, data: toPartDto(part) }, 200);
  });

  routes.openapi(deletePart, async (c) => {
    await partService.delete(c.get('auth').shopId, c.req.valid('param').id);
    return c.json({ success: true as const, data: { deleted: true as const } }, 200);
  });

  return routes;
}
