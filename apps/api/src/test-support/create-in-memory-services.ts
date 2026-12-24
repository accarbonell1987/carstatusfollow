import { FakeChatModel, FakeStructuredModel, FakeSummaryModel } from '../assistant/index.js';
import { PLAN_MODULES, type PlanLimits, type PlanModule } from '../domain/plan.js';
import type { PlatformAi } from '../domain/platform-ai.js';
import { roundMoney } from '../domain/service-order.js';
import { createShopLogoLinker } from '../domain/shop.js';
import { createPlatformAi } from '../lib/platform-ai.js';
import { InMemoryMailer } from '../mail/index.js';
import { AiCreditInMemoryRepository } from '../repositories/ai-credits/index.js';
import { AppointmentInMemoryRepository } from '../repositories/appointments/index.js';
import { AssistantConversationInMemoryRepository } from '../repositories/assistant-conversations/index.js';
import { AssistantRunInMemoryRepository } from '../repositories/assistant-runs/index.js';
import { AssistantSettingsInMemoryRepository } from '../repositories/assistant-settings/index.js';
import type { AuthRepository } from '../repositories/auth/index.js';
import { CustomerNoticeInMemoryRepository } from '../repositories/customer-notices/index.js';
import { CustomerInMemoryRepository } from '../repositories/customers/index.js';
import { DashboardListRepository } from '../repositories/dashboard/index.js';
import { DictationRunInMemoryRepository } from '../repositories/dictation-runs/index.js';
import { FeedbackInMemoryRepository } from '../repositories/feedback/index.js';
import { IntakeDraftInMemoryRepository } from '../repositories/intake-drafts/index.js';
import { MaintenanceDueInMemoryRepository } from '../repositories/maintenance-dues/index.js';
import { MaintenanceRuleInMemoryRepository } from '../repositories/maintenance-rules/index.js';
import { MaintenanceSettingsInMemoryRepository } from '../repositories/maintenance-settings/index.js';
import { NomenclatorInMemoryRepository } from '../repositories/nomenclators/index.js';
import { PartInMemoryRepository } from '../repositories/parts/index.js';
import { PlatformAiModelInMemoryRepository } from '../repositories/platform-ai-models/index.js';
import { PortalInMemoryRepository } from '../repositories/portal/index.js';
import { RepairJobInMemoryRepository } from '../repositories/repair-jobs/index.js';
import { RepairTemplateInMemoryRepository } from '../repositories/repair-templates/index.js';
import { ServiceOrderIntakeInMemoryRepository } from '../repositories/service-order-intakes/index.js';
import { ServiceOrderLogNoteInMemoryRepository } from '../repositories/service-order-log-notes/index.js';
import { ServiceOrderPhotoInMemoryRepository } from '../repositories/service-order-photos/index.js';
import { ServiceOrderInMemoryRepository } from '../repositories/service-orders/index.js';
import { ServiceTypeInMemoryRepository } from '../repositories/service-types/index.js';
import { ShopInMemoryRepository } from '../repositories/shops/index.js';
import { StarterCatalogInMemoryRepository } from '../repositories/starter-catalog/index.js';
import { UsageInMemoryRepository } from '../repositories/usage/index.js';
import { VehicleCatalogInMemoryRepository } from '../repositories/vehicle-catalog/index.js';
import { VehiclePhotoInMemoryRepository } from '../repositories/vehicle-photos/index.js';
import { VehicleSummaryInMemoryRepository } from '../repositories/vehicle-summaries/index.js';
import { VehicleInMemoryRepository } from '../repositories/vehicles/index.js';
import { AiCreditReportService } from '../services/ai-credit-report.service.js';
import { AppointmentService } from '../services/appointment.service.js';
import { AssistantChatService } from '../services/assistant-chat.service.js';
import { AssistantSettingsService } from '../services/assistant-settings.service.js';
import { CustomerNotificationService } from '../services/customer-notification.service.js';
import { CustomerService } from '../services/customer.service.js';
import { DashboardService } from '../services/dashboard.service.js';
import { DictationService } from '../services/dictation.service.js';
import { FeedbackService } from '../services/feedback.service.js';
import { IntakeDraftService } from '../services/intake-draft.service.js';
import { IntakeLearningService } from '../services/intake-learning.service.js';
import { MaintenanceDueService } from '../services/maintenance-due.service.js';
import { MaintenanceRuleService } from '../services/maintenance-rule.service.js';
import { NomenclatorService } from '../services/nomenclator.service.js';
import { PartService } from '../services/part.service.js';
import { PlanUsageService } from '../services/plan-usage.service.js';
import { PlatformAiModelService } from '../services/platform-ai-models.service.js';
import { PortalAccessService } from '../services/portal-access.service.js';
import { PortalService } from '../services/portal.service.js';
import { RepairJobService } from '../services/repair-job.service.js';
import { RepairTemplateService } from '../services/repair-template.service.js';
import { ServiceOrderIntakeService } from '../services/service-order-intake.service.js';
import { ServiceOrderLogNoteService } from '../services/service-order-log-note.service.js';
import { ServiceOrderPhotoService } from '../services/service-order-photo.service.js';
import { ServiceOrderService } from '../services/service-order.service.js';
import { ServiceTypeService } from '../services/service-type.service.js';
import { ShopPlanService } from '../services/shop-plan.service.js';
import { ShopService } from '../services/shop.service.js';
import { StaffNotificationService } from '../services/staff-notification.service.js';
import { StarterCatalogService } from '../services/starter-catalog.service.js';
import { TeamService } from '../services/team.service.js';
import { UsageService } from '../services/usage.service.js';
import { VehicleCatalogService } from '../services/vehicle-catalog.service.js';
import { VehicleHistoryService } from '../services/vehicle-history.service.js';
import { VehicleMaintenancePlanService } from '../services/vehicle-maintenance-plan.service.js';
import { VehiclePhotoService } from '../services/vehicle-photo.service.js';
import { VehicleStickerService } from '../services/vehicle-sticker.service.js';
import { VehicleSummaryService } from '../services/vehicle-summary.service.js';
import { VehicleService } from '../services/vehicle.service.js';
import { FakeSpeechSynthesizer } from '../speech/index.js';
import { InMemoryPhotoStorage } from '../storage/index.js';
import { FakeTranscriber } from '../transcription/index.js';

/**
 * Every domain service over in-memory repositories, wired the way index.ts wires the Prisma
 * ones. The repositories come back too, so tests can arrange data the API cannot. Every
 * shop's plan holds `modules`, all of them unless a test says otherwise. `staff` is where
 * comments find their author and the owners who hear about new vehicles; the test app
 * passes its signed-in users.
 */
import { InMemoryTeamDirectory } from './in-memory-team-directory.js';

/** Every provider with a key: Claude for the text tasks, OpenAI to hear and to speak. */
export const TEST_PLATFORM_AI: PlatformAi = createPlatformAi({
  ANTHROPIC_API_KEY: 'sk-ant-platform',
  OPENAI_API_KEY: 'sk-openai-platform',
  DEEPSEEK_API_KEY: 'sk-deepseek-platform',
  DEEPGRAM_API_KEY: 'dg-platform',
});

export function createInMemoryServices({
  now,
  modules = PLAN_MODULES,
  staff = {
    getProfile: () => Promise.resolve(null),
    listOwners: () => Promise.resolve([]),
    removeMembersExcept: () => Promise.resolve(),
  },
  planLimits = {},
  platformAi = TEST_PLATFORM_AI,
}: {
  now?: (() => Date) | undefined;
  modules?: readonly PlanModule[] | undefined;
  /** The caps of every shop's plan; none by default. */
  planLimits?: PlanLimits | undefined;
  staff?: Pick<AuthRepository, 'getProfile' | 'listOwners' | 'removeMembersExcept'> | undefined;
  /** The platform's AI accounts; every provider has a key by default. */
  platformAi?: PlatformAi | undefined;
} = {}) {
  const customerRepository = new CustomerInMemoryRepository();
  const vehicleRepository = new VehicleInMemoryRepository(
    (shopId, customerId) => {
      const owner = customerRepository.customers.find(
        (customer) => customer.shopId === shopId && customer.id === customerId
      );
      return owner ? { id: owner.id, name: owner.name, phone: owner.phone } : undefined;
    },
    (shopId, vehicleId) => serviceOrderRepository.visitsFor(shopId, vehicleId)
  );
  const serviceTypeRepository = new ServiceTypeInMemoryRepository();
  const partRepository = new PartInMemoryRepository();
  const serviceOrderRepository: ServiceOrderInMemoryRepository = new ServiceOrderInMemoryRepository(
    (shopId, input) => {
      const vehicle = vehicleRepository.vehicles.find(
        (stored) => stored.shopId === shopId && stored.id === input.vehicleId
      );
      const customer = customerRepository.customers.find(
        (stored) => stored.shopId === shopId && stored.id === input.customerId
      );
      if (!vehicle || !customer) {
        throw new Error('Test data: the order needs a vehicle and customer of the same shop');
      }
      return {
        vehicle: { id: vehicle.id, make: vehicle.make, model: vehicle.model, plate: vehicle.plate },
        customer: { id: customer.id, name: customer.name, phone: customer.phone },
      };
    }
  );

  const photoRepository = new ServiceOrderPhotoInMemoryRepository();
  const photoStorage = new InMemoryPhotoStorage();
  const serviceOrderPhotoService = new ServiceOrderPhotoService(
    photoRepository,
    serviceOrderRepository,
    photoStorage
  );
  const vehiclePhotoRepository = new VehiclePhotoInMemoryRepository();
  const vehiclePhotoService = new VehiclePhotoService(
    vehiclePhotoRepository,
    vehicleRepository,
    photoStorage
  );

  const findServiceType = async (shopId: string, id: string) => {
    const serviceType = await serviceTypeRepository.findById(shopId, id);
    return serviceType ? { id: serviceType.id, name: serviceType.name } : null;
  };
  const maintenanceRuleRepository = new MaintenanceRuleInMemoryRepository(findServiceType);
  const repairTemplateRepository = new RepairTemplateInMemoryRepository();
  const maintenanceDueRepository = new MaintenanceDueInMemoryRepository(
    async (shopId, vehicleId, serviceTypeId) => {
      const vehicle = vehicleRepository.vehicles.find(
        (stored) => stored.shopId === shopId && stored.id === vehicleId
      );
      const customer = customerRepository.customers.find(
        (stored) => stored.shopId === shopId && stored.id === vehicle?.customerId
      );
      const serviceType = await findServiceType(shopId, serviceTypeId);
      if (!vehicle || !customer || !serviceType) {
        return null;
      }
      return {
        vehicle: {
          id: vehicle.id,
          make: vehicle.make,
          model: vehicle.model,
          plate: vehicle.plate,
          usageUnit: vehicle.usageUnit,
          currentOdometer: vehicle.currentOdometer,
        },
        customer: {
          id: customer.id,
          name: customer.name,
          phone: customer.phone,
          notifyOptIn: customer.notifyOptIn,
        },
        serviceType,
      };
    }
  );
  const maintenanceDueService = new MaintenanceDueService(maintenanceDueRepository, {
    rules: maintenanceRuleRepository,
    settings: new MaintenanceSettingsInMemoryRepository(),
    vehicles: vehicleRepository,
    now,
  });

  const shopRepository = new ShopInMemoryRepository(createShopLogoLinker('https://api.test/api'));
  const shopPlanService = new ShopPlanService(shopRepository, () => Promise.resolve([...modules]));
  const isPortalEnabled = (shopId: string) => shopPlanService.hasModule(shopId, 'portal');
  const mailer = new InMemoryMailer();
  const feedbackRepository = new FeedbackInMemoryRepository(
    { 'shop-1': 'Shop 1', 'shop-2': 'Shop 2' },
    now
  );
  const portalRepository = new PortalInMemoryRepository((shopId, vehicleId) => {
    const vehicle = vehicleRepository.vehicles.find(
      (stored) => stored.shopId === shopId && stored.id === vehicleId
    );
    return vehicle
      ? { customerId: vehicle.customerId, make: vehicle.make, model: vehicle.model }
      : undefined;
  }, now);
  customerRepository.visitsOf = (shopId, customerId) =>
    serviceOrderRepository.customerVisitsFor(shopId, customerId);
  customerRepository.hasUsedPortal = (shopId, customerId) =>
    portalRepository.sessions.some(
      (session) => session.shopId === shopId && session.customerId === customerId
    );
  const usageRepository = new UsageInMemoryRepository();
  const usageService = new UsageService(usageRepository, { now });
  const portalAccessService = new PortalAccessService(
    portalRepository,
    {
      customers: customerRepository,
      shops: shopRepository,
      mailer,
      isPortalEnabled,
      usage: usageService,
    },
    { portalUrl: 'https://portal.test', linkTtlDays: 7, sessionTtlDays: 90, now }
  );

  const repairJobRepository = new RepairJobInMemoryRepository(
    (shopId, input) => {
      const vehicle = vehicleRepository.vehicles.find(
        (stored) => stored.shopId === shopId && stored.id === input.vehicleId
      );
      const customer = customerRepository.customers.find(
        (stored) => stored.shopId === shopId && stored.id === input.customerId
      );
      if (!vehicle || !customer) {
        throw new Error('Test data: the repair needs a vehicle and customer of the same shop');
      }
      return {
        vehicle: { id: vehicle.id, make: vehicle.make, model: vehicle.model, plate: vehicle.plate },
        customer: { id: customer.id, name: customer.name, phone: customer.phone },
      };
    },
    async (shopId, id) => {
      const order = await serviceOrderRepository.findById(shopId, id);
      if (!order) {
        return null;
      }
      const totalOf = (kind: 'labor' | 'part') =>
        roundMoney(
          order.items
            .filter((item) => item.kind === kind)
            .reduce((sum, item) => sum + item.lineTotal, 0)
        );
      return {
        id: order.id,
        number: order.number,
        status: order.status,
        total: order.total,
        laborTotal: totalOf('labor'),
        partsTotal: totalOf('part'),
        openedAt: order.openedAt,
        finishedAt: order.finishedAt,
      };
    }
  );

  const customerNoticeRepository = new CustomerNoticeInMemoryRepository();
  const customerNotificationService = new CustomerNotificationService({
    customers: customerRepository,
    shops: shopRepository,
    repairJobs: repairJobRepository,
    portal: portalAccessService,
    notices: customerNoticeRepository,
    mailer,
    isPortalEnabled,
  });

  const appointmentRepository = new AppointmentInMemoryRepository((shopId, input) => {
    const vehicle = vehicleRepository.vehicles.find(
      (stored) => stored.shopId === shopId && stored.id === input.vehicleId
    );
    const customer = customerRepository.customers.find(
      (stored) => stored.shopId === shopId && stored.id === input.customerId
    );
    if (!vehicle || !customer) {
      return null;
    }
    const serviceType = input.serviceTypeId
      ? serviceTypeRepository.serviceTypes.find((stored) => stored.id === input.serviceTypeId)
      : undefined;
    return {
      customer: {
        id: customer.id,
        name: customer.name,
        phone: customer.phone,
        email: customer.email,
      },
      vehicle: { id: vehicle.id, make: vehicle.make, model: vehicle.model, plate: vehicle.plate },
      serviceType: serviceType ? { id: serviceType.id, name: serviceType.name } : null,
    };
  }, now);

  const vehicleCatalogRepository = new VehicleCatalogInMemoryRepository();
  const nomenclatorRepository = new NomenclatorInMemoryRepository();

  const serviceOrderIntakeRepository = new ServiceOrderIntakeInMemoryRepository();
  const intakeDraftRepository = new IntakeDraftInMemoryRepository();
  const serviceOrderIntakeService = new ServiceOrderIntakeService(
    serviceOrderIntakeRepository,
    serviceOrderRepository,
    { voiceNotes: intakeDraftRepository, storage: photoStorage }
  );

  const assistantRunRepository = new AssistantRunInMemoryRepository();
  const dictationRunRepository = new DictationRunInMemoryRepository();
  const aiCreditRepository = new AiCreditInMemoryRepository({
    drafts: intakeDraftRepository,
    dictationRuns: dictationRunRepository,
    assistantRuns: assistantRunRepository,
  });
  const planUsageService = new PlanUsageService({
    limits: () => Promise.resolve(planLimits),
    orders: serviceOrderRepository,
    credits: aiCreditRepository,
    shops: shopRepository,
    now,
  });
  const aiCreditReportService = new AiCreditReportService({
    credits: aiCreditRepository,
    limits: () => Promise.resolve(planLimits),
    now,
  });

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
    now,
  });

  const assistantSettingsRepository = new AssistantSettingsInMemoryRepository();
  const platformAiModelRepository = new PlatformAiModelInMemoryRepository();
  const platformAiModelService = new PlatformAiModelService(platformAiModelRepository, platformAi);
  const assistantSettingsService = new AssistantSettingsService(
    assistantSettingsRepository,
    platformAi,
    platformAiModelService
  );
  const intakeModel = new FakeStructuredModel();
  const transcriber = new FakeTranscriber();
  const intakeLearningService = new IntakeLearningService(intakeDraftRepository, {
    orders: serviceOrderRepository,
    intakes: serviceOrderIntakeRepository,
    dictationRuns: dictationRunRepository,
    assistantRuns: assistantRunRepository,
    now,
  });
  const intakeDraftService = new IntakeDraftService(intakeDraftRepository, {
    settings: assistantSettingsService,
    // One fake for every provider: which one answers is the settings' business.
    models: { claude: intakeModel, openai: intakeModel, deepseek: intakeModel },
    transcribers: { openai: transcriber, deepgram: transcriber },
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

  const dictationModel = new FakeStructuredModel();
  const dictationService = new DictationService(dictationRunRepository, {
    settings: assistantSettingsService,
    models: { claude: dictationModel, openai: dictationModel, deepseek: dictationModel },
    shops: shopRepository,
    orders: serviceOrderRepository,
    intakes: serviceOrderIntakeRepository,
    vehicles: vehicleRepository,
    serviceTypes: serviceTypeRepository,
    parts: partRepository,
    history: vehicleHistoryService,
    credits: planUsageService,
  });

  const teamDirectory = new InMemoryTeamDirectory();
  const vehicleSummaryRepository = new VehicleSummaryInMemoryRepository();
  const summaryModel = new FakeSummaryModel();
  const speechSynthesizer = new FakeSpeechSynthesizer();
  const vehicleSummaryService = new VehicleSummaryService(vehicleSummaryRepository, {
    settings: assistantSettingsService,
    // One fake for every provider: which one answers is the settings' business.
    models: { claude: summaryModel, openai: summaryModel, deepseek: summaryModel },
    speech: { openai: speechSynthesizer },
    storage: photoStorage,
    vehicles: vehicleRepository,
    history: vehicleHistoryService,
    runs: assistantRunRepository,
    now,
  });

  const dashboardService = new DashboardService(
    new DashboardListRepository(serviceOrderRepository, appointmentRepository, repairJobRepository),
    shopRepository,
    maintenanceDueService,
    now
  );
  const customerService = new CustomerService(customerRepository, serviceOrderRepository);
  const vehicleService = new VehicleService(
    vehicleRepository,
    customerRepository,
    serviceOrderRepository,
    vehiclePhotoService,
    new StaffNotificationService({
      staff,
      customers: customerRepository,
      shops: shopRepository,
      mailer,
    }),
    maintenanceDueService
  );
  const appointmentService = new AppointmentService(appointmentRepository, {
    vehicles: vehicleRepository,
    serviceTypes: serviceTypeRepository,
    shops: shopRepository,
    notifications: customerNotificationService,
    now,
  });
  const assistantConversationRepository = new AssistantConversationInMemoryRepository();
  const chatModel = new FakeChatModel();
  const assistantChatService = new AssistantChatService(assistantConversationRepository, {
    settings: assistantSettingsService,
    credits: planUsageService,
    // One fake for every provider: which one answers is the settings' business.
    models: { claude: chatModel, openai: chatModel, deepseek: chatModel },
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
    now,
  });

  return {
    dashboardService,
    customerService,
    vehicleService,
    assistantChatService,
    vehiclePhotoService,
    vehicleCatalogService: new VehicleCatalogService(vehicleCatalogRepository, vehicleRepository),
    nomenclatorService: new NomenclatorService(nomenclatorRepository),
    serviceTypeService: new ServiceTypeService(serviceTypeRepository),
    partService: new PartService(partRepository, shopRepository),
    starterCatalogService: new StarterCatalogService(
      new StarterCatalogInMemoryRepository({
        serviceTypes: serviceTypeRepository,
        parts: partRepository,
        rules: maintenanceRuleRepository,
        repairTemplates: repairTemplateRepository,
      })
    ),
    serviceOrderService,
    serviceOrderPhotoService,
    serviceOrderIntakeService,
    serviceOrderLogNoteService: new ServiceOrderLogNoteService(
      new ServiceOrderLogNoteInMemoryRepository(),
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
      feedbackRepository,
      { staff, customers: customerRepository, storage: photoStorage, mailer },
      { recipient: 'feedback@carstatus.test', appVersion: 'test' }
    ),
    assistantSettingsService,
    intakeDraftService,
    intakeLearningService,
    dictationService,
    usageService,
    teamService: new TeamService(teamDirectory, staff),
    planUsageService,
    aiCreditReportService,
    platformAiModelService,
    repositories: {
      aiCreditRepository,
      assistantSettingsRepository,
      intakeDraftRepository,
      dictationRunRepository,
      assistantRunRepository,
      assistantConversationRepository,
      chatModel,
      intakeModel,
      dictationModel,
      transcriber,
      vehicleSummaryRepository,
      summaryModel,
      speechSynthesizer,
      customerRepository,
      vehicleRepository,
      photoRepository,
      vehiclePhotoRepository,
      vehicleCatalogRepository,
      nomenclatorRepository,
      photoStorage,
      maintenanceDueRepository,
      portalRepository,
      appointmentRepository,
      serviceOrderRepository,
      customerNoticeRepository,
      serviceOrderIntakeRepository,
      usageRepository,
      feedbackRepository,
      mailer,
      teamDirectory,
    },
  };
}
