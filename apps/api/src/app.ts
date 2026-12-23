import { swaggerUI } from '@hono/swagger-ui';
import { OpenAPIHono } from '@hono/zod-openapi';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';

import type { EntitlementChecker } from './lib/entitlements.js';
import type { PlanLimitsReader } from './lib/plan-limits.js';
import { errorHandler } from './middleware/error-handler.js';
import { createAppointmentRoutes } from './routes/appointments/appointments.routes.js';
import { createAssistantRoutes } from './routes/assistant/assistant.routes.js';
import { createAssistantConversationRoutes } from './routes/assistant-conversations/assistant-conversations.routes.js';
import { createAuthRoutes } from './routes/auth/auth.routes.js';
import { createCatalogRoutes } from './routes/catalog/catalog.routes.js';
import { createCustomerNoticeRoutes } from './routes/customer-notices/customer-notices.routes.js';
import { createCustomerRoutes } from './routes/customers/customers.routes.js';
import { createDashboardRoutes } from './routes/dashboard/dashboard.routes.js';
import {
  createFeedbackRoutes,
  createPortalFeedbackRoutes,
} from './routes/feedback/feedback.routes.js';
import { createHealthRoutes } from './routes/health/health.routes.js';
import { createIntakeDraftRoutes } from './routes/intake-drafts/intake-drafts.routes.js';
import { createInternalRoutes } from './routes/internal/internal.routes.js';
import { createMaintenanceRoutes } from './routes/maintenance/maintenance.routes.js';
import { createMaintenanceRuleRoutes } from './routes/maintenance-rules/maintenance-rules.routes.js';
import { createNomenclatorRoutes } from './routes/nomenclators/nomenclators.routes.js';
import { createPartRoutes } from './routes/parts/parts.routes.js';
import { createPlanRoutes } from './routes/plan/plan.routes.js';
import { createPortalRoutes } from './routes/portal/portal.routes.js';
import { createPortalAppointmentRoutes } from './routes/portal-appointments/portal-appointments.routes.js';
import { createPortalSharingRoutes } from './routes/portal-sharing/portal-sharing.routes.js';
import { createRepairJobRoutes } from './routes/repair-jobs/repair-jobs.routes.js';
import { createRepairTemplateRoutes } from './routes/repair-templates/repair-templates.routes.js';
import { createServiceOrderIntakeRoutes } from './routes/service-order-intakes/service-order-intakes.routes.js';
import { createServiceOrderLogNoteRoutes } from './routes/service-order-log-notes/service-order-log-notes.routes.js';
import { createServiceOrderPhotoRoutes } from './routes/service-order-photos/service-order-photos.routes.js';
import { createServiceOrderRoutes } from './routes/service-orders/service-orders.routes.js';
import { createServiceTypeRoutes } from './routes/service-types/service-types.routes.js';
import { createShopLogoRoutes, createShopRoutes } from './routes/shop/shop.routes.js';
import { createTeamRoutes } from './routes/team/team.routes.js';
import { createVehicleCatalogRoutes } from './routes/vehicle-catalog/vehicle-catalog.routes.js';
import { createVehicleHistoryRoutes } from './routes/vehicle-history/vehicle-history.routes.js';
import {
  createVehicleCoverRoutes,
  createVehiclePhotoRoutes,
} from './routes/vehicle-photos/vehicle-photos.routes.js';
import { createVehicleSummaryRoutes } from './routes/vehicle-summaries/vehicle-summaries.routes.js';
import { createVehicleRoutes } from './routes/vehicles/vehicles.routes.js';
import type { AiCreditReportService } from './services/ai-credit-report.service.js';
import type { AppointmentService } from './services/appointment.service.js';
import type { AssistantChatService } from './services/assistant-chat.service.js';
import type { AssistantSettingsService } from './services/assistant-settings.service.js';
import type { AuthService } from './services/auth.service.js';
import type { CustomerNotificationService } from './services/customer-notification.service.js';
import type { CustomerService } from './services/customer.service.js';
import type { DashboardService } from './services/dashboard.service.js';
import type { DictationService } from './services/dictation.service.js';
import type { FeedbackService } from './services/feedback.service.js';
import type { HomeSummaryService } from './services/home-summary.service.js';
import type { IntakeDraftService } from './services/intake-draft.service.js';
import type { IntakeLearningService } from './services/intake-learning.service.js';
import type { MaintenanceDueService } from './services/maintenance-due.service.js';
import type { MaintenanceRuleService } from './services/maintenance-rule.service.js';
import type { NomenclatorService } from './services/nomenclator.service.js';
import type { PartService } from './services/part.service.js';
import type { PlanUsageService } from './services/plan-usage.service.js';
import type { PlatformAiModelService } from './services/platform-ai-models.service.js';
import type { PortalAccessService } from './services/portal-access.service.js';
import type { PortalService } from './services/portal.service.js';
import type { RepairJobService } from './services/repair-job.service.js';
import type { RepairTemplateService } from './services/repair-template.service.js';
import type { ServiceOrderIntakeService } from './services/service-order-intake.service.js';
import type { ServiceOrderLogNoteService } from './services/service-order-log-note.service.js';
import type { ServiceOrderPhotoService } from './services/service-order-photo.service.js';
import type { ServiceOrderService } from './services/service-order.service.js';
import type { ServiceTypeService } from './services/service-type.service.js';
import type { ShopResetService } from './services/shop-reset.service.js';
import type { ShopService } from './services/shop.service.js';
import type { StarterCatalogService } from './services/starter-catalog.service.js';
import type { TeamService } from './services/team.service.js';
import type { UsageService } from './services/usage.service.js';
import type { VehicleCatalogService } from './services/vehicle-catalog.service.js';
import type { VehicleHistoryService } from './services/vehicle-history.service.js';
import type { VehicleMaintenancePlanService } from './services/vehicle-maintenance-plan.service.js';
import type { VehiclePhotoService } from './services/vehicle-photo.service.js';
import type { VehicleStickerService } from './services/vehicle-sticker.service.js';
import type { VehicleSummaryService } from './services/vehicle-summary.service.js';
import type { VehicleService } from './services/vehicle.service.js';

export interface AppDependencies {
  authService: AuthService;
  dashboardService: DashboardService;
  customerService: CustomerService;
  vehicleService: VehicleService;
  vehiclePhotoService: VehiclePhotoService;
  vehicleCatalogService: VehicleCatalogService;
  nomenclatorService: NomenclatorService;
  serviceTypeService: ServiceTypeService;
  partService: PartService;
  starterCatalogService: StarterCatalogService;
  serviceOrderService: ServiceOrderService;
  serviceOrderPhotoService: ServiceOrderPhotoService;
  serviceOrderIntakeService: ServiceOrderIntakeService;
  serviceOrderLogNoteService: ServiceOrderLogNoteService;
  customerNotificationService: CustomerNotificationService;
  repairJobService: RepairJobService;
  repairTemplateService: RepairTemplateService;
  maintenanceRuleService: MaintenanceRuleService;
  maintenanceDueService: MaintenanceDueService;
  vehicleMaintenancePlanService: VehicleMaintenancePlanService;
  vehicleHistoryService: VehicleHistoryService;
  vehicleSummaryService: VehicleSummaryService;
  vehicleStickerService: VehicleStickerService;
  portalAccessService: PortalAccessService;
  portalService: PortalService;
  appointmentService: AppointmentService;
  shopService: ShopService;
  feedbackService: FeedbackService;
  assistantSettingsService: AssistantSettingsService;
  assistantChatService: AssistantChatService;
  intakeDraftService: IntakeDraftService;
  intakeLearningService: IntakeLearningService;
  dictationService: DictationService;
  teamService: TeamService;
  planUsageService: PlanUsageService;
  /** The IAM entitlement cache; the IAM purges it through /api/internal. Omitted in tests. */
  entitlements?: Pick<EntitlementChecker, 'purge'> | undefined;
  planLimits?: Pick<PlanLimitsReader, 'purge'> | undefined;
  /** Usage metrics, read by Corehub through /api/internal. Omitted in tests. */
  usageService?: Pick<UsageService, 'getSummary'> | undefined;
  /** What the hub's home shows of the shop, read by the IAM. Omitted in tests. */
  homeSummaryService?: Pick<HomeSummaryService, 'getSummary'> | undefined;
  /** Every shop's AI credits and the packs Corehub sells, through /api/internal. */
  aiCreditReportService?: Pick<AiCreditReportService, 'report' | 'addPack'> | undefined;
  /** Which model does each text task, as Corehub picks it through /api/internal. */
  platformAiModelService?: Pick<PlatformAiModelService, 'overview' | 'choose'> | undefined;
  /** Empties a pilot shop on Corehub's request; only wired where SHOP_RESET_ENABLED is set. */
  shopResetService?: Pick<ShopResetService, 'reset'> | undefined;
  corsOrigin: string | string[];
  /** The deployed version, reported by /health; 'dev' outside a built image. */
  appVersion?: string | undefined;
  /** Request logging is noise in tests. */
  isLoggingEnabled?: boolean | undefined;
}

/**
 * Builds the HTTP app from already-wired services. Kept apart from index.ts so tests can
 * drive the real routes with app.request() and an in-memory repository.
 */
export function createApp({
  authService,
  dashboardService,
  customerService,
  vehicleService,
  vehiclePhotoService,
  vehicleCatalogService,
  nomenclatorService,
  serviceTypeService,
  partService,
  starterCatalogService,
  serviceOrderService,
  serviceOrderPhotoService,
  serviceOrderIntakeService,
  serviceOrderLogNoteService,
  customerNotificationService,
  repairJobService,
  repairTemplateService,
  maintenanceRuleService,
  maintenanceDueService,
  vehicleMaintenancePlanService,
  vehicleHistoryService,
  vehicleSummaryService,
  vehicleStickerService,
  portalAccessService,
  portalService,
  appointmentService,
  shopService,
  feedbackService,
  assistantSettingsService,
  assistantChatService,
  intakeDraftService,
  intakeLearningService,
  dictationService,
  teamService,
  planUsageService,
  entitlements,
  planLimits,
  usageService,
  homeSummaryService,
  aiCreditReportService,
  platformAiModelService,
  shopResetService,
  corsOrigin,
  appVersion = 'dev',
  isLoggingEnabled = true,
}: AppDependencies): OpenAPIHono {
  const app = new OpenAPIHono();

  if (isLoggingEnabled) {
    app.use('*', logger());
  }
  // Bearer tokens are accepted by the API, so a wildcard must never be reflected as CORS permission.
  const allowedOrigins = (Array.isArray(corsOrigin) ? corsOrigin : [corsOrigin]).filter(
    (origin) => origin !== '*'
  );
  app.use(cors({ origin: (origin) => (allowedOrigins.includes(origin) ? origin : null) }));

  app.route('/health', createHealthRoutes({ version: appVersion }));
  app.route('/api/auth', createAuthRoutes(authService));
  app.route('/api/dashboard', createDashboardRoutes(dashboardService, authService));
  app.route('/api/shop', createShopRoutes(shopService, authService));
  app.route('/api/shop-logos', createShopLogoRoutes(shopService));
  app.route('/api/team', createTeamRoutes(teamService, authService));
  app.route('/api/plan', createPlanRoutes(planUsageService, authService));
  app.route('/api/feedback', createFeedbackRoutes(feedbackService, authService));
  app.route('/api/customers', createCustomerRoutes(customerService, authService));
  app.route('/api/vehicles', createVehicleRoutes(vehicleService, authService));
  app.route('/api/vehicles', createVehicleHistoryRoutes(vehicleHistoryService, authService));
  app.route('/api/vehicles', createVehicleSummaryRoutes(vehicleSummaryService, authService));
  app.route('/api/vehicles', createVehiclePhotoRoutes(vehiclePhotoService, authService));
  app.route('/api/vehicle-covers', createVehicleCoverRoutes(vehiclePhotoService, authService));
  app.route('/api/vehicle-catalog', createVehicleCatalogRoutes(vehicleCatalogService, authService));
  app.route('/api/nomenclators', createNomenclatorRoutes(nomenclatorService));
  app.route('/api/service-types', createServiceTypeRoutes(serviceTypeService, authService));
  app.route('/api/parts', createPartRoutes(partService, authService));
  app.route('/api/catalog', createCatalogRoutes(starterCatalogService, authService));
  app.route('/api/service-orders', createServiceOrderRoutes(serviceOrderService, authService));
  app.route(
    '/api/service-orders',
    createServiceOrderPhotoRoutes(serviceOrderPhotoService, authService)
  );
  app.route(
    '/api/service-orders',
    createServiceOrderIntakeRoutes(serviceOrderIntakeService, authService)
  );
  app.route(
    '/api/service-orders',
    createServiceOrderLogNoteRoutes(serviceOrderLogNoteService, authService)
  );
  app.route(
    '/api',
    createCustomerNoticeRoutes(customerNotificationService, serviceOrderService, authService)
  );
  app.route(
    '/api/assistant',
    createAssistantRoutes(
      assistantSettingsService,
      intakeDraftService,
      intakeLearningService,
      dictationService,
      authService
    )
  );
  app.route(
    '/api/assistant/conversations',
    createAssistantConversationRoutes(assistantChatService, authService)
  );
  app.route('/api/intake-drafts', createIntakeDraftRoutes(intakeDraftService, authService));
  app.route('/api/repair-jobs', createRepairJobRoutes(repairJobService, authService));
  app.route(
    '/api/repair-templates',
    createRepairTemplateRoutes(repairTemplateService, authService)
  );
  app.route(
    '/api/maintenance-rules',
    createMaintenanceRuleRoutes(maintenanceRuleService, authService)
  );
  app.route(
    '/api/maintenance',
    createMaintenanceRoutes(maintenanceDueService, vehicleMaintenancePlanService, authService)
  );
  app.route(
    '/api',
    createPortalSharingRoutes(portalAccessService, vehicleStickerService, authService)
  );
  app.route('/api/appointments', createAppointmentRoutes(appointmentService, authService));
  app.route('/api/portal', createPortalRoutes(portalAccessService, portalService));
  app.route(
    '/api/portal/appointments',
    createPortalAppointmentRoutes(portalAccessService, appointmentService)
  );

  app.route(
    '/api/portal/feedback',
    createPortalFeedbackRoutes(feedbackService, portalAccessService)
  );

  // Feedback is always wired, so the internal routes always exist; each one checks the token.
  app.route(
    '/api/internal',
    createInternalRoutes({
      entitlements,
      planLimits,
      usage: usageService,
      homeSummary: homeSummaryService,
      aiCredits: aiCreditReportService,
      aiModels: platformAiModelService,
      feedback: feedbackService,
      identity: authService,
      shopReset: shopResetService,
    })
  );

  app.get('/', (c) => c.json({ name: 'carstatusfollow-api', version: '0.0.0', docs: '/docs' }));

  app.openAPIRegistry.registerComponent('securitySchemes', 'bearerAuth', {
    type: 'http',
    scheme: 'bearer',
  });
  app.openAPIRegistry.registerComponent('securitySchemes', 'portalToken', {
    type: 'apiKey',
    in: 'header',
    name: 'X-Portal-Token',
  });
  app.doc('/openapi.json', {
    openapi: '3.0.0',
    info: {
      title: 'CarStatusFollow API',
      version: '0.0.0',
      description: 'Maintenance records for shops and their customers',
    },
  });
  app.get('/docs', swaggerUI({ url: '/openapi.json' }));

  app.onError(errorHandler);

  return app;
}
