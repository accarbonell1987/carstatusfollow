/**
 * Routes the core-platform IAM calls, not people. Kept out of the OpenAPI docs and guarded
 * by the shared internal token. The IAM posts here whenever it changes what a tenant may
 * use or what its plan caps, so a new plan, a revoked trial or a new quota applies on the
 * next request, not after the cache. Corehub's backoffice reads every shop's usage, AI credits
 * and comments about CarStatus here, and loads the AI credit packs it sells. It also posts a
 * person's new email or name here, so the local copy follows the IAM, and reads what the hub's
 * home shows that person.
 */
import { z } from '@hono/zod-openapi';
import { Hono } from 'hono';

import { FEEDBACK_STATUSES } from '../../domain/feedback.js';
import { ValidationError } from '../../errors.js';
import type { EntitlementChecker } from '../../lib/entitlements.js';
import { requireInternalToken } from '../../lib/internal-token.js';
import type { PlanLimitsReader } from '../../lib/plan-limits.js';
import type { AiCreditReportService } from '../../services/ai-credit-report.service.js';
import type { AuthService } from '../../services/auth.service.js';
import type { FeedbackService } from '../../services/feedback.service.js';
import type { HomeSummaryService } from '../../services/home-summary.service.js';
import type { PlatformAiModelService } from '../../services/platform-ai-models.service.js';
import type { ShopResetService } from '../../services/shop-reset.service.js';
import type { UsageService } from '../../services/usage.service.js';
import { toFeedbackDto } from '../feedback/feedback.schemas.js';

export interface InternalRoutesDependencies {
  entitlements?: Pick<EntitlementChecker, 'purge'> | undefined;
  planLimits?: Pick<PlanLimitsReader, 'purge'> | undefined;
  usage?: Pick<UsageService, 'getSummary'> | undefined;
  homeSummary?: Pick<HomeSummaryService, 'getSummary'> | undefined;
  aiCredits?: Pick<AiCreditReportService, 'report' | 'addPack'> | undefined;
  aiModels?: Pick<PlatformAiModelService, 'overview' | 'choose'> | undefined;
  feedback?: Pick<FeedbackService, 'list' | 'setStatus'> | undefined;
  identity?: Pick<AuthService, 'updateIdentity'> | undefined;
  /** Only where resetting is allowed (SHOP_RESET_ENABLED): without it the route does not exist. */
  shopReset?: Pick<ShopResetService, 'reset'> | undefined;
}

const FeedbackQuerySchema = z.object({
  status: z.enum(FEEDBACK_STATUSES).optional(),
  limit: z.coerce.number().int().min(1).max(500).default(200),
});

const FeedbackStatusBodySchema = z.object({ status: z.enum(FEEDBACK_STATUSES) });

/** Role keys and module ids travel as a comma-separated list; an empty one is no items. */
const ListParamSchema = z
  .string()
  .default('')
  .transform((value) => value.split(',').filter((item) => item !== ''));

const HomeSummaryQuerySchema = z.object({
  tenantId: z.string().min(1),
  role: z.string().min(1),
  productRoles: ListParamSchema,
  modules: ListParamSchema,
});

const AiUsageQuerySchema = z.object({ month: z.string() });

const AiCreditPackBodySchema = z.object({
  credits: z.number().int(),
  note: z
    .string()
    .trim()
    .max(500)
    .nullish()
    .transform((value) => (value === '' ? null : (value ?? null))),
});

const AiModelChoiceSchema = z.object({
  reception: z.string().min(1).nullable(),
  summary: z.string().min(1).nullable(),
});

const ShopResetBodySchema = z.object({ confirmName: z.string().min(1) });

const UserIdentityBodySchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  fullName: z.string().trim().min(1).max(255),
});

/** These routes sit outside the OpenAPI router, so they validate by hand with the same error. */
function parse<S extends z.ZodTypeAny>(schema: S, value: unknown): z.infer<S> {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new ValidationError('Validation failed', result.error.issues);
  }
  return result.data as z.infer<S>;
}

export function createInternalRoutes({
  entitlements,
  planLimits,
  usage,
  homeSummary,
  aiCredits,
  aiModels,
  feedback,
  identity,
  shopReset,
}: InternalRoutesDependencies): Hono {
  const routes = new Hono();

  if (entitlements) {
    routes.post('/entitlements/purge', requireInternalToken(), async (c) => {
      const body = (await c.req.json().catch(() => ({}))) as { tenantId?: unknown };
      entitlements.purge(typeof body.tenantId === 'string' ? body.tenantId : undefined);
      return c.json({ success: true as const, data: { purged: true as const } }, 200);
    });
  }

  // The IAM posts here when an admin edits a plan's quotas (people, orders, AI credits).
  if (planLimits) {
    routes.post('/quotas/purge', requireInternalToken(), (c) => {
      planLimits.purge();
      return c.json({ success: true as const, data: { purged: true as const } }, 200);
    });
  }

  if (usage) {
    routes.get('/usage', requireInternalToken({ isRequired: true }), async (c) =>
      c.json({ success: true as const, data: await usage.getSummary() }, 200)
    );
  }

  // Corehub's home, for one person of the tenant: their figures, what is pending and shortcuts.
  if (homeSummary) {
    routes.get('/home-summary', requireInternalToken({ isRequired: true }), async (c) => {
      const { tenantId, role, productRoles, modules } = parse(
        HomeSummaryQuerySchema,
        c.req.query()
      );
      const data = await homeSummary.getSummary({
        tenantId,
        tenantRole: role,
        productRoles,
        moduleIds: modules,
      });
      return c.json({ success: true as const, data }, 200);
    });
  }

  // Corehub's backoffice: every shop's AI credits for a month, and the packs it sells.
  if (aiCredits) {
    routes.get('/ai-usage', requireInternalToken({ isRequired: true }), async (c) => {
      const { month } = parse(AiUsageQuerySchema, c.req.query());
      return c.json({ success: true as const, data: await aiCredits.report(month) }, 200);
    });

    routes.post(
      '/shops/:tenantId/ai-credit-packs',
      requireInternalToken({ isRequired: true }),
      async (c) => {
        const { credits, note } = parse(
          AiCreditPackBodySchema,
          await c.req.json().catch(() => ({}))
        );
        const result = await aiCredits.addPack(c.req.param('tenantId'), { credits, note });
        return c.json({ success: true as const, data: result }, 201);
      }
    );
  }

  // Which model does each text task for every shop; null goes back to the server's default.
  if (aiModels) {
    routes.get('/ai-models', requireInternalToken({ isRequired: true }), async (c) =>
      c.json({ success: true as const, data: await aiModels.overview() }, 200)
    );

    routes.put('/ai-models', requireInternalToken({ isRequired: true }), async (c) => {
      const choice = parse(AiModelChoiceSchema, await c.req.json().catch(() => ({})));
      return c.json({ success: true as const, data: await aiModels.choose(choice) }, 200);
    });
  }

  if (feedback) {
    routes.get('/feedback', requireInternalToken({ isRequired: true }), async (c) => {
      const filter = parse(FeedbackQuerySchema, c.req.query());
      const entries = await feedback.list(filter);
      return c.json({ success: true as const, data: entries.map(toFeedbackDto) }, 200);
    });

    routes.patch('/feedback/:id', requireInternalToken({ isRequired: true }), async (c) => {
      const { status } = parse(FeedbackStatusBodySchema, await c.req.json().catch(() => ({})));
      const updated = await feedback.setStatus(c.req.param('id'), status);
      return c.json({ success: true as const, data: toFeedbackDto(updated) }, 200);
    });
  }

  // The IAM's user id is the link, never the email: an email can repeat across tenants.
  if (identity) {
    routes.post(
      '/users/:iamUserId/identity',
      requireInternalToken({ isRequired: true }),
      async (c) => {
        const { email, fullName } = parse(
          UserIdentityBodySchema,
          await c.req.json().catch(() => ({}))
        );
        const iamUserId = c.req.param('iamUserId');
        const user = await identity.updateIdentity(iamUserId, { email, name: fullName });
        return c.json(
          { success: true as const, data: { iamUserId, email: user.email, name: user.name } },
          200
        );
      }
    );
  }

  if (shopReset) {
    routes.post('/shops/:tenantId/reset', requireInternalToken({ isRequired: true }), async (c) => {
      const { confirmName } = parse(ShopResetBodySchema, await c.req.json().catch(() => ({})));
      const summary = await shopReset.reset(c.req.param('tenantId'), confirmName);
      return c.json({ success: true as const, data: summary }, 200);
    });
  }

  return routes;
}
