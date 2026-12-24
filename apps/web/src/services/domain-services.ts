/**
 * Domain Services Registry
 *
 * Orchestrates the creation and caching of all domain services.
 * Services are created lazily on first access (singleton pattern).
 *
 * To add custom methods beyond CRUD, use the extension pattern:
 * @see ./extensions/ for examples
 */
import {
  createAppointmentExtensions,
  createAssistantExtensions,
  createCatalogExtensions,
  createCustomerExtensions,
  createCustomerNoticeExtensions,
  createDashboardExtensions,
  createFeedbackExtensions,
  createMaintenanceExtensions,
  createShopExtensions,
  createPortalExtensions,
  createRepairJobExtensions,
  createServiceOrderExtensions,
  createSessionExtensions,
  createPartExtensions,
  createPlanExtensions,
  createTeamExtensions,
  createNomenclatorExtensions,
  createVehicleCatalogExtensions,
  createVehicleExtensions,
  type AppointmentExtensions,
  type AssistantExtensions,
  type CatalogExtensions,
  type CustomerExtensions,
  type CustomerNoticeExtensions,
  type DashboardExtensions,
  type FeedbackExtensions,
  type MaintenanceExtensions,
  type ShopExtensions,
  type PortalExtensions,
  type RepairJobExtensions,
  type ServiceOrderExtensions,
  type SessionExtensions,
  type PartExtensions,
  type PlanExtensions,
  type TeamExtensions,
  type NomenclatorExtensions,
  type VehicleCatalogExtensions,
  type VehicleExtensions,
} from './extensions';
import type { DomainServices } from './types';

import { coreServices, getFile, portalClient, postForm } from '@/lib/services';
import type {
  Appointment,
  AssistantResource,
  CatalogResource,
  Customer,
  CustomerCreate,
  CustomerNoticeResource,
  CustomerUpdate,
  FeedbackResource,
  MaintenanceDue,
  MaintenanceRule,
  MaintenanceRuleCreate,
  MaintenanceRuleUpdate,
  Part,
  PartCreate,
  PartUpdate,
  PortalResource,
  RepairJob,
  RepairJobCreate,
  RepairJobUpdate,
  RepairTemplate,
  RepairTemplateCreate,
  RepairTemplateUpdate,
  ServiceOrderCreate,
  ServiceOrderSummary,
  ServiceOrderUpdate,
  ServiceType,
  ServiceTypeCreate,
  ServiceTypeUpdate,
  Session,
  ShopResource,
  PlanResource,
  TeamResource,
  Vehicle,
  NomenclatorResource,
  VehicleCatalogResource,
  VehicleCreate,
  VehicleUpdate,
} from '@/types/entities';

// ─── Singleton Instance ────────────────────────────────

let _services: DomainServices | null = null;

// ─── Public API ────────────────────────────────────────

/**
 * Get or create the domain services singleton.
 * Call this after coreServices is initialized.
 */
export function getDomainServices(): DomainServices {
  if (!_services) {
    const { createService } = coreServices;

    _services = {
      dashboard: createService<{ id: string }, never, never, DashboardExtensions>(
        '/dashboard',
        createDashboardExtensions
      ),
      session: createService<Session, never, never, SessionExtensions>(
        '/auth',
        createSessionExtensions
      ),
      shop: createService<ShopResource, never, never, ShopExtensions>(
        '/shop',
        createShopExtensions(postForm)
      ),
      plan: createService<PlanResource, never, never, PlanExtensions>(
        '/plan',
        createPlanExtensions
      ),
      team: createService<TeamResource, never, never, TeamExtensions>(
        '/team',
        createTeamExtensions
      ),
      feedback: createService<FeedbackResource, never, never, FeedbackExtensions>(
        '/feedback',
        createFeedbackExtensions(postForm)
      ),
      customers: createService<Customer, CustomerCreate, CustomerUpdate, CustomerExtensions>(
        '/customers',
        createCustomerExtensions
      ),
      vehicles: createService<Vehicle, VehicleCreate, VehicleUpdate, VehicleExtensions>(
        '/vehicles',
        createVehicleExtensions(getFile, postForm)
      ),
      vehicleCatalog: createService<VehicleCatalogResource, never, never, VehicleCatalogExtensions>(
        '/vehicle-catalog',
        createVehicleCatalogExtensions
      ),
      nomenclators: createService<NomenclatorResource, never, never, NomenclatorExtensions>(
        '/nomenclators',
        createNomenclatorExtensions
      ),
      serviceTypes: createService<ServiceType, ServiceTypeCreate, ServiceTypeUpdate>(
        '/service-types'
      ),
      parts: createService<Part, PartCreate, PartUpdate, PartExtensions>(
        '/parts',
        createPartExtensions
      ),
      catalog: createService<CatalogResource, never, never, CatalogExtensions>(
        '/catalog',
        createCatalogExtensions
      ),
      serviceOrders: createService<
        ServiceOrderSummary,
        ServiceOrderCreate,
        ServiceOrderUpdate,
        ServiceOrderExtensions
      >('/service-orders', createServiceOrderExtensions(postForm)),
      repairJobs: createService<RepairJob, RepairJobCreate, RepairJobUpdate, RepairJobExtensions>(
        '/repair-jobs',
        createRepairJobExtensions
      ),
      repairTemplates: createService<RepairTemplate, RepairTemplateCreate, RepairTemplateUpdate>(
        '/repair-templates'
      ),
      maintenanceRules: createService<
        MaintenanceRule,
        MaintenanceRuleCreate,
        MaintenanceRuleUpdate
      >('/maintenance-rules'),
      maintenance: createService<MaintenanceDue, never, never, MaintenanceExtensions>(
        '/maintenance',
        createMaintenanceExtensions
      ),
      portal: createService<PortalResource, never, never, PortalExtensions>(
        '/portal',
        createPortalExtensions(portalClient)
      ),
      appointments: createService<Appointment, never, never, AppointmentExtensions>(
        '/appointments',
        createAppointmentExtensions
      ),
      customerNotices: createService<
        CustomerNoticeResource,
        never,
        never,
        CustomerNoticeExtensions
      >('/customer-notices', createCustomerNoticeExtensions),
      assistant: createService<AssistantResource, never, never, AssistantExtensions>(
        '/assistant',
        createAssistantExtensions(postForm)
      ),
    };
  }

  return _services;
}

/**
 * Reset services singleton.
 * Useful for testing or when auth context changes.
 */
export function resetDomainServices(): void {
  _services = null;
}
