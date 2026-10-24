import { createRoute, z, type OpenAPIHono } from '@hono/zod-openapi';

import { createApiRouter } from '../../lib/create-api-router.js';
import type { NomenclatorService } from '../../services/nomenclator.service.js';

const NomenclatorGroupSchema = z
  .object({
    group: z.string().openapi({ example: 'ORD' }),
    entries: z.array(
      z.object({
        value: z.string().openapi({ example: 'REC' }),
        code: z.string().openapi({ example: 'received' }),
        text: z.string().openapi({ example: 'RECIBIDA' }),
      })
    ),
  })
  .openapi('NomenclatorGroup');

const NomenclatorsResponseSchema = z
  .object({ success: z.literal(true), data: z.array(NomenclatorGroupSchema) })
  .openapi('Nomenclators');

const listNomenclators = createRoute({
  method: 'get',
  path: '/',
  tags: ['Nomenclators'],
  summary: 'Every state as group, 3-letter value and short text',
  responses: {
    200: {
      content: { 'application/json': { schema: NomenclatorsResponseSchema } },
      description: 'The nomenclator groups, each with its entries in order',
    },
  },
});

/**
 * Public: the customer portal shows the same badges and carries no staff session, and the
 * table holds nothing private. Cached for a few minutes, so a text edited there shows soon.
 */
export function createNomenclatorRoutes(nomenclatorService: NomenclatorService): OpenAPIHono {
  const routes = createApiRouter();

  routes.openapi(listNomenclators, async (c) => {
    const groups = await nomenclatorService.list();
    c.header('Cache-Control', 'public, max-age=300');
    return c.json({ success: true as const, data: groups }, 200);
  });

  return routes;
}
