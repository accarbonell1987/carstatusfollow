import { serve } from '@hono/node-server';

import { createApp } from './app.js';
import {
  createChatModels,
  createStructuredModels,
  createSummaryModels,
} from './assistant/index.js';
import { config } from './config.js';
import { CARSTATUS_PRODUCT_ID } from './domain/auth.js';
import { PLAN_MODULES, type PlanLimits } from './domain/plan.js';
import { CARSTATUS_MANIFEST } from './domain/product-manifest.js';
import { createShopLogoLinker } from './domain/shop.js';
import { createEntitlementChecker } from './lib/entitlements.js';
import {
  createAccessTokenVerifier,
  createIdentityFetcher,
  createRemoteKeySet,
} from './lib/iam-client.js';
import { createIamTeamDirectory } from './lib/iam-team-client.js';
import { createPlanLimitsReader } from './lib/plan-limits.js';
import { createPlatformAi, describePlatformAi } from './lib/platform-ai.js';
import { createPrismaClient } from './lib/prisma.js';
import { registerProduct } from './lib/product-registration.js';
import { getTestIdentity, verifyTestSession } from './lib/test-sessions.js';
import { ConsoleMailer, SmtpMailer, type Mailer } from './mail/index.js';
import { AiCreditPrismaRepository } from './repositories/ai-credits/index.js';
import { AppointmentPrismaRepository } from './repositories/appointments/index.js';
import { AssistantConversationPrismaRepository } from './repositories/assistant-conversations/index.js';
import { AssistantRunPrismaRepository } from './repositories/assistant-runs/index.js';
import { AssistantSettingsPrismaRepository } from './repositories/assistant-settings/index.js';
import { AuthPrismaRepository } from './repositories/auth/index.js';
import { CustomerNoticePrismaRepository } from './repositories/customer-notices/index.js';
import { CustomerPrismaRepository } from './repositories/customers/index.js';
import { DashboardPrismaRepository } from './repositories/dashboard/index.js';
import { DictationRunPrismaRepository } from './repositories/dictation-runs/index.js';
import { FeedbackPrismaRepository } from './repositories/feedback/index.js';
import { IntakeDraftPrismaRepository } from './repositories/intake-drafts/index.js';
import { MaintenanceDuePrismaRepository } from './repositories/maintenance-dues/index.js';
import { MaintenanceRulePrismaRepository } from './repositories/maintenance-rules/index.js';
import { MaintenanceSettingsPrismaRepository } from './repositories/maintenance-settings/index.js';
import { NomenclatorPrismaRepository } from './repositories/nomenclators/index.js';
import { PartPrismaRepository } from './repositories/parts/index.js';
import { PlatformAiModelPrismaRepository } from './repositories/platform-ai-models/index.js';
import { PortalPrismaRepository } from './repositories/portal/index.js';
import { RepairJobPrismaRepository } from './repositories/repair-jobs/index.js';
import { RepairTemplatePrismaRepository } from './repositories/repair-templates/index.js';
import { ServiceOrderIntakePrismaRepository } from './repositories/service-order-intakes/index.js';
import { ServiceOrderLogNotePrismaRepository } from './repositories/service-order-log-notes/index.js';
import { ServiceOrderPhotoPrismaRepository } from './repositories/service-order-photos/index.js';
import { ServiceOrderPrismaRepository } from './repositories/service-orders/index.js';
import { ServiceTypePrismaRepository } from './repositories/service-types/index.js';
import { ShopResetPrismaRepository } from './repositories/shop-reset/index.js';
import { ShopPrismaRepository } from './repositories/shops/index.js';
import { StarterCatalogPrismaRepository } from './repositories/starter-catalog/index.js';
import { UsagePrismaRepository } from './repositories/usage/index.js';
import { VehicleCatalogPrismaRepository } from './repositories/vehicle-catalog/index.js';
import { VehiclePhotoPrismaRepository } from './repositories/vehicle-photos/index.js';
import { VehicleSummaryPrismaRepository } from './repositories/vehicle-summaries/index.js';
import { VehiclePrismaRepository } from './repositories/vehicles/index.js';
import { AiCreditReportService } from './services/ai-credit-report.service.js';
import { AppointmentService } from './services/appointment.service.js';
import { AssistantChatService } from './services/assistant-chat.service.js';
import { AssistantSettingsService } from './services/assistant-settings.service.js';
import { AuthService } from './services/auth.service.js';
import { CustomerNotificationService } from './services/customer-notification.service.js';
import { CustomerService } from './services/customer.service.js';
import { DashboardService } from './services/dashboard.service.js';
import { DictationService } from './services/dictation.service.js';
import { FeedbackService } from './services/feedback.service.js';
import { HomeSummaryService } from './services/home-summary.service.js';
import { IntakeDraftService } from './services/intake-draft.service.js';
import { IntakeLearningService } from './services/intake-learning.service.js';
import { MaintenanceDueService } from './services/maintenance-due.service.js';
import { MaintenanceRuleService } from './services/maintenance-rule.service.js';
import { NomenclatorService } from './services/nomenclator.service.js';
import { PartService } from './services/part.service.js';
import { PlanUsageService } from './services/plan-usage.service.js';
import { PlatformAiModelService } from './services/platform-ai-models.service.js';
import { PortalAccessService } from './services/portal-access.service.js';
import { PortalService } from './services/portal.service.js';
import { RepairJobService } from './services/repair-job.service.js';
import { RepairTemplateService } from './services/repair-template.service.js';
import { ServiceOrderIntakeService } from './services/service-order-intake.service.js';
import { ServiceOrderLogNoteService } from './services/service-order-log-note.service.js';
import { ServiceOrderPhotoService } from './services/service-order-photo.service.js';
import { ServiceOrderService } from './services/service-order.service.js';
import { ServiceTypeService } from './services/service-type.service.js';
import { ShopPlanService } from './services/shop-plan.service.js';
import { ShopResetService } from './services/shop-reset.service.js';
import { ShopService } from './services/shop.service.js';
import { StaffNotificationService } from './services/staff-notification.service.js';
import { StarterCatalogService } from './services/starter-catalog.service.js';
import { TeamService } from './services/team.service.js';
import { UsageService } from './services/usage.service.js';
import { VehicleCatalogService } from './services/vehicle-catalog.service.js';
import { VehicleHistoryService } from './services/vehicle-history.service.js';
import { VehicleMaintenancePlanService } from './services/vehicle-maintenance-plan.service.js';
import { VehiclePhotoService } from './services/vehicle-photo.service.js';
import { VehicleStickerService } from './services/vehicle-sticker.service.js';
import { VehicleSummaryService } from './services/vehicle-summary.service.js';
import { VehicleService } from './services/vehicle.service.js';
import { createSpeechSynthesizers } from './speech/index.js';
import { S3PhotoStorage, UnconfiguredPhotoStorage, type PhotoStorage } from './storage/index.js';
import { createTranscribers } from './transcription/index.js';

// Composition root: the only place that knows which implementations are wired together.
const prisma = createPrismaClient(config.CARSTATUS_DATABASE_URL);

const logoUrl = createShopLogoLinker(config.PUBLIC_API_URL);
const usageService = new UsageService(new UsagePrismaRepository(prisma));
const starterCatalogService = new StarterCatalogService(new StarterCatalogPrismaRepository(prisma));
// Test sessions (scripts/evaluar.sh) stand in for the IAM: every module, no caps.
const { TEST_SESSIONS_ENABLED: isTestSession } = config;
if (isTestSession) {
  console.warn('TEST SESSIONS ON: sign-in skips the IAM. Never in production.');
}
const entitlements = isTestSession
  ? { getModules: () => Promise.resolve([...PLAN_MODULES]), purge: () => undefined }
  : createEntitlementChecker({ iamUrl: config.IAM_URL, productId: CARSTATUS_PRODUCT_ID });
const planLimits = isTestSession
  ? { getLimits: () => Promise.resolve<PlanLimits>({}), purge: () => undefined }
  : createPlanLimitsReader({ iamUrl: config.IAM_URL, productId: CARSTATUS_PRODUCT_ID });
const authRepository = new AuthPrismaRepository(prisma, logoUrl);
const authService = new AuthService(authRepository, {
  verifyAccessToken: isTestSession
    ? verifyTestSession
    : createAccessTokenVerifier({
        keySet: createRemoteKeySet(config.IAM_URL),
        issuer: config.IAM_JWT_ISSUER,
      }),
  getIdentity: isTestSession ? getTestIdentity : createIdentityFetcher(config.IAM_URL),
  // A shop created on its tenant's first sign-in starts with the suggested catalog, as a
  // seeded one does.
  onShopCreated: (shopId) => starterCatalogService.apply(shopId),
  getModules: (tenantId) => entitlements.getModules(tenantId),
  getUserLimit: async (tenantId) => (await planLimits.getLimits(tenantId)).users,
  onAuthenticated: ({ shopId, userId }) => {
    usageService.trackActivity(shopId, 'staff', userId);
  },
});

const customerRepository = new CustomerPrismaRepository(prisma);
const vehicleRepository = new VehiclePrismaRepository(prisma);
const serviceTypeRepository = new ServiceTypePrismaRepository(prisma);
const partRepository = new PartPrismaRepository(prisma);
const serviceOrderRepository = new ServiceOrderPrismaRepository(prisma);
const serviceOrderIntakeRepository = new ServiceOrderIntakePrismaRepository(prisma);
const photoStorage = createPhotoStorage();
const intakeDraftRepository = new IntakeDraftPrismaRepository(prisma);
const serviceOrderIntakeService = new ServiceOrderIntakeService(
  serviceOrderIntakeRepository,
  serviceOrderRepository,
  { voiceNotes: intakeDraftRepository, storage: photoStorage }
);
const shopRepository = new ShopPrismaRepository(prisma, logoUrl);
const aiCreditRepository = new AiCreditPrismaRepository(prisma);
const planUsageService = new PlanUsageService({
  limits: async (shopId) => {
    const tenantId = await shopRepository.findTenantId(shopId);
    return tenantId ? planLimits.getLimits(tenantId) : {};
  },
  orders: serviceOrderRepository,
  credits: aiCreditRepository,
  shops: shopRepository,
});

function createPhotoStorage(): PhotoStorage {
  const { STORAGE_BUCKET, STORAGE_ACCESS_KEY_ID, STORAGE_SECRET_ACCESS_KEY } = config;
  if (!STORAGE_BUCKET || !STORAGE_ACCESS_KEY_ID || !STORAGE_SECRET_ACCESS_KEY) {
    console.warn('Photo storage is not configured: set STORAGE_BUCKET and its keys to enable it');
    return new UnconfiguredPhotoStorage();
  }
  return new S3PhotoStorage({
    endpoint: config.STORAGE_ENDPOINT,
    publicEndpoint: config.STORAGE_PUBLIC_ENDPOINT,
    region: config.STORAGE_REGION,
    bucket: STORAGE_BUCKET,
    accessKeyId: STORAGE_ACCESS_KEY_ID,
    secretAccessKey: STORAGE_SECRET_ACCESS_KEY,
    forcePathStyle: config.STORAGE_FORCE_PATH_STYLE,
    urlTtlSeconds: config.STORAGE_URL_TTL_SECONDS,
  });
}

function createMailer(): Mailer {
  if (!config.MAIL_SMTP_URL) {
    console.warn('Email is not configured: set MAIL_SMTP_URL to send it; until then it is logged');
    return new ConsoleMailer();
  }
  return new SmtpMailer({ url: config.MAIL_SMTP_URL, from: config.MAIL_FROM });
}

const mailer = createMailer();
const shopPlanService = new ShopPlanService(shopRepository, (tenantId) =>
  entitlements.getModules(tenantId)
);
const isPortalEnabled = (shopId: string) => shopPlanService.hasModule(shopId, 'portal');
const portalAccessService = new PortalAccessService(
  new PortalPrismaRepository(prisma),
  {
    customers: customerRepository,
    shops: shopRepository,
    mailer,
    isPortalEnabled,
    usage: usageService,
  },
  {
    portalUrl: config.PORTAL_URL,
    linkTtlDays: config.PORTAL_LINK_TTL_DAYS,
    sessionTtlDays: config.PORTAL_SESSION_TTL_DAYS,
  }
);

const repairJobRepository = new RepairJobPrismaRepository(prisma);
const customerNotificationService = new CustomerNotificationService({
  customers: customerRepository,
  shops: shopRepository,
  repairJobs: repairJobRepository,
  portal: portalAccessService,
  notices: new CustomerNoticePrismaRepository(prisma),
  mailer,
  isPortalEnabled,
});

const maintenanceRuleRepository = new MaintenanceRulePrismaRepository(prisma);
const maintenanceDueRepository = new MaintenanceDuePrismaRepository(prisma);
const maintenanceDueService = new MaintenanceDueService(maintenanceDueRepository, {
  rules: maintenanceRuleRepository,
  settings: new MaintenanceSettingsPrismaRepository(prisma),
  vehicles: vehicleRepository,
});

const serviceOrderPhotoService = new ServiceOrderPhotoService(
  new ServiceOrderPhotoPrismaRepository(prisma),
  serviceOrderRepository,
  photoStorage
);
const vehiclePhotoService = new VehiclePhotoService(
  new VehiclePhotoPrismaRepository(prisma),
  vehicleRepository,
  photoStorage
);

const vehicleCatalogService = new VehicleCatalogService(
  new VehicleCatalogPrismaRepository(prisma),
  vehicleRepository
);
// The curated list ships with the code, so each start adds what a release added to it: a
// few queries, idempotent, and only additive. Suggestions are a convenience, so a failure is
// logged and the API serves anyway; `pnpm --filter @app/api db:catalog:vehicles` retries it.
async function importCuratedVehicleCatalog(): Promise<void> {
  try {
    const { makesAdded, modelsAdded } = await vehicleCatalogService.importCurated();
    if (makesAdded > 0 || modelsAdded > 0) {
      console.log(
        `Vehicle catalog: added ${String(makesAdded)} makes, ${String(modelsAdded)} models`
      );
    }
  } catch (error) {
    console.warn('Vehicle catalog import failed; suggestions may be incomplete', error);
  }
}
void importCuratedVehicleCatalog();

const nomenclatorService = new NomenclatorService(new NomenclatorPrismaRepository(prisma));
// Same idea for the nomenclators: each start adds the rows the code knows and the table lacks,
// never touching a text edited there. Without them the screens fall back to their own copy.
async function importDefaultNomenclators(): Promise<void> {
  try {
    const added = await nomenclatorService.importDefaults();
    if (added > 0) {
      console.log(`Nomenclators: added ${String(added)} rows`);
    }
  } catch (error) {
    console.warn('Nomenclator import failed; screens use their built-in texts', error);
  }
}
void importDefaultNomenclators();

const serviceOrderService = new ServiceOrderService(serviceOrderRepository, {
  vehicles: vehicleRepository,
  serviceTypes: serviceTypeRepository,
  parts: partRepository,
  photos: serviceOrderPhotoService,
  maintenance: maintenanceDueService,
  notifications: customerNotificationService,
  intakes: serviceOrderIntakeService,
  drafts: intakeDraftRepository,
  planUsage: planUsageService,
});

const repairTemplateRepository = new RepairTemplatePrismaRepository(prisma);
const repairJobService = new RepairJobService(repairJobRepository, {
  vehicles: vehicleRepository,
  orders: serviceOrderService,
});

const vehicleHistoryService = new VehicleHistoryService({
  vehicles: vehicleRepository,
  orders: serviceOrderRepository,
  shops: shopRepository,
  maintenance: maintenanceDueService,
  intakes: serviceOrderIntakeRepository,
  repairs: repairJobService,
});

const platformAi = createPlatformAi(config);
console.log(`Assistant: ${describePlatformAi(platformAi)}`);
const platformAiModelService = new PlatformAiModelService(
  new PlatformAiModelPrismaRepository(prisma),
  platformAi
);
const assistantSettingsService = new AssistantSettingsService(
  new AssistantSettingsPrismaRepository(prisma),
  platformAi,
  platformAiModelService
);
const assistantRunRepository = new AssistantRunPrismaRepository(prisma);
const dictationRunRepository = new DictationRunPrismaRepository(prisma);
const intakeLearningService = new IntakeLearningService(intakeDraftRepository, {
  orders: serviceOrderRepository,
  intakes: serviceOrderIntakeRepository,
  dictationRuns: dictationRunRepository,
  assistantRuns: assistantRunRepository,
});
const structuredModels = createStructuredModels();
const intakeDraftService = new IntakeDraftService(intakeDraftRepository, {
  settings: assistantSettingsService,
  models: structuredModels,
  transcribers: createTranscribers(),
  storage: photoStorage,
  shops: shopRepository,
  vehicles: vehicleRepository,
  serviceTypes: serviceTypeRepository,
  parts: partRepository,
  templates: repairTemplateRepository,
  history: vehicleHistoryService,
  learning: intakeLearningService,
  credits: planUsageService,
});
const dictationService = new DictationService(dictationRunRepository, {
  settings: assistantSettingsService,
  models: structuredModels,
  shops: shopRepository,
  orders: serviceOrderRepository,
  intakes: serviceOrderIntakeRepository,
  vehicles: vehicleRepository,
  serviceTypes: serviceTypeRepository,
  parts: partRepository,
  history: vehicleHistoryService,
  credits: planUsageService,
});

const vehicleSummaryService = new VehicleSummaryService(
  new VehicleSummaryPrismaRepository(prisma),
  {
    settings: assistantSettingsService,
    models: createSummaryModels(),
    speech: createSpeechSynthesizers(),
    storage: photoStorage,
    vehicles: vehicleRepository,
    history: vehicleHistoryService,
    runs: assistantRunRepository,
  }
);

const dashboardService = new DashboardService(
  new DashboardPrismaRepository(prisma, repairJobRepository),
  shopRepository,
  maintenanceDueService
);
const customerService = new CustomerService(customerRepository, serviceOrderRepository);
const vehicleService = new VehicleService(
  vehicleRepository,
  customerRepository,
  serviceOrderRepository,
  vehiclePhotoService,
  new StaffNotificationService({
    staff: authRepository,
    customers: customerRepository,
    shops: shopRepository,
    mailer,
  }),
  maintenanceDueService
);
const appointmentService = new AppointmentService(new AppointmentPrismaRepository(prisma), {
  vehicles: vehicleRepository,
  serviceTypes: serviceTypeRepository,
  shops: shopRepository,
  notifications: customerNotificationService,
});
const assistantChatService = new AssistantChatService(
  new AssistantConversationPrismaRepository(prisma),
  {
    credits: planUsageService,
    settings: assistantSettingsService,
    models: createChatModels(),
    shops: shopRepository,
    tools: {
      orders: serviceOrderService,
      customers: customerService,
      vehicles: vehicleService,
      history: vehicleHistoryService,
      appointments: appointmentService,
      maintenance: maintenanceDueService,
      dashboard: dashboardService,
    },
    runs: assistantRunRepository,
  }
);

const app = createApp({
  authService,
  dashboardService,
  customerService,
  vehicleService,
  vehiclePhotoService,
  vehicleCatalogService,
  nomenclatorService,
  serviceTypeService: new ServiceTypeService(serviceTypeRepository),
  partService: new PartService(partRepository, shopRepository),
  starterCatalogService,
  entitlements,
  planLimits,
  usageService,
  serviceOrderService,
  serviceOrderPhotoService,
  serviceOrderIntakeService,
  serviceOrderLogNoteService: new ServiceOrderLogNoteService(
    new ServiceOrderLogNotePrismaRepository(prisma),
    serviceOrderRepository
  ),
  customerNotificationService,
  repairJobService,
  repairTemplateService: new RepairTemplateService(repairTemplateRepository),
  maintenanceRuleService: new MaintenanceRuleService(maintenanceRuleRepository, {
    serviceTypes: serviceTypeRepository,
  }),
  maintenanceDueService,
  vehicleMaintenancePlanService: new VehicleMaintenancePlanService({
    rules: maintenanceRuleRepository,
    dues: maintenanceDueRepository,
    maintenance: maintenanceDueService,
    vehicles: vehicleRepository,
    serviceTypes: serviceTypeRepository,
  }),
  vehicleHistoryService,
  vehicleSummaryService,
  vehicleStickerService: new VehicleStickerService({
    vehicles: vehicleRepository,
    shops: shopRepository,
    portal: portalAccessService,
  }),
  portalAccessService,
  portalService: new PortalService({
    customers: customerRepository,
    shops: shopRepository,
    vehicles: vehicleRepository,
    orders: serviceOrderRepository,
    repairJobs: repairJobRepository,
    maintenance: maintenanceDueService,
    photos: serviceOrderPhotoService,
    vehiclePhotos: vehiclePhotoService,
  }),
  appointmentService,
  shopService: new ShopService(shopRepository, photoStorage),
  feedbackService: new FeedbackService(
    new FeedbackPrismaRepository(prisma),
    { staff: authRepository, customers: customerRepository, storage: photoStorage, mailer },
    { recipient: config.FEEDBACK_EMAIL ?? null, appVersion: config.APP_VERSION }
  ),
  assistantSettingsService,
  assistantChatService,
  intakeDraftService,
  intakeLearningService,
  dictationService,
  planUsageService,
  platformAiModelService,
  homeSummaryService: new HomeSummaryService({
    dashboard: dashboardService,
    shops: shopRepository,
    tenants: aiCreditRepository,
  }),
  aiCreditReportService: new AiCreditReportService({
    credits: aiCreditRepository,
    limits: (tenantId) => planLimits.getLimits(tenantId),
  }),
  teamService: new TeamService(createIamTeamDirectory(config.IAM_URL), authRepository),
  shopResetService: config.SHOP_RESET_ENABLED
    ? new ShopResetService(new ShopResetPrismaRepository(prisma), photoStorage)
    : undefined,
  corsOrigin: config.CORS_ORIGIN,
  appVersion: config.APP_VERSION,
});

// Voice notes expire; the sweep runs at start and once a day, and never stops the API.
const DAY_MS = 24 * 60 * 60 * 1000;
function purgeExpiredVoiceNotes(): void {
  intakeDraftService
    .purgeExpiredAudio(config.INTAKE_AUDIO_RETENTION_DAYS)
    .then((purged) => {
      if (purged > 0) {
        console.log(`Removed ${String(purged)} expired reception voice notes`);
      }
    })
    .catch((error: unknown) => {
      console.error('Could not remove expired reception voice notes:', error);
    });
}
purgeExpiredVoiceNotes();
setInterval(purgeExpiredVoiceNotes, DAY_MS).unref();

// Tell the IAM what CarStatus is (modules, roles, starting plans), in the background.
if (!isTestSession) {
  void registerProduct({
    iamUrl: config.IAM_URL,
    manifest: CARSTATUS_MANIFEST,
    webUrl: config.PORTAL_URL,
  });
}

serve({ fetch: app.fetch, port: config.PORT });
console.log(`Server running on port ${String(config.PORT)}`);
console.log(`API docs: http://localhost:${String(config.PORT)}/docs`);
