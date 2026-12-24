/**
 * Domain Services Types
 *
 * Shared type definitions for the domain services layer.
 */
import type { CrudService } from '@core/core/services';

import type {
  AppointmentExtensions,
  AssistantExtensions,
  CatalogExtensions,
  CustomerExtensions,
  CustomerNoticeExtensions,
  DashboardExtensions,
  FeedbackExtensions,
  PartExtensions,
  PlanExtensions,
  TeamExtensions,
  MaintenanceExtensions,
  PortalExtensions,
  RepairJobExtensions,
  ServiceOrderExtensions,
  SessionExtensions,
  ShopExtensions,
  NomenclatorExtensions,
  VehicleCatalogExtensions,
  VehicleExtensions,
} from './extensions';

import type {
  Appointment,
  AssistantResource,
  CatalogResource,
  Customer,
  CustomerCreate,
  CustomerNoticeResource,
  CustomerUpdate,
  FeedbackResource,
  PlanResource,
  TeamResource,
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
  Vehicle,
  NomenclatorResource,
  VehicleCatalogResource,
  VehicleCreate,
  VehicleUpdate,
} from '@/types/entities';

// ─── Domain Services Interface ─────────────────────────

/**
 * All domain services available in the application.
 *
 * One entry per API resource. Declare it here, then build it in
 * `getDomainServices()`. For custom methods beyond CRUD, see ./extensions/
 */
export interface DomainServices {
  dashboard: CrudService<{ id: string }, never, never> & DashboardExtensions;
  session: CrudService<Session, never, never> & SessionExtensions;
  shop: CrudService<ShopResource, never, never> & ShopExtensions;
  /** Comments about CarStatus for the people who build it; anyone on the staff sends them. */
  plan: CrudService<PlanResource, never, never> & PlanExtensions;
  team: CrudService<TeamResource, never, never> & TeamExtensions;
  feedback: CrudService<FeedbackResource, never, never> & FeedbackExtensions;
  customers: CrudService<Customer, CustomerCreate, CustomerUpdate> & CustomerExtensions;
  vehicles: CrudService<Vehicle, VehicleCreate, VehicleUpdate> & VehicleExtensions;
  /** Make and model suggestions for the vehicle form; the form still takes any text. */
  vehicleCatalog: CrudService<VehicleCatalogResource, never, never> & VehicleCatalogExtensions;
  /** The states' short texts, from the nomenclator table. */
  nomenclators: CrudService<NomenclatorResource, never, never> & NomenclatorExtensions;
  serviceTypes: CrudService<ServiceType, ServiceTypeCreate, ServiceTypeUpdate>;
  parts: CrudService<Part, PartCreate, PartUpdate> & PartExtensions;
  /** The suggested starter catalog; only owners may call it. */
  catalog: CrudService<CatalogResource, never, never> & CatalogExtensions;
  serviceOrders: CrudService<ServiceOrderSummary, ServiceOrderCreate, ServiceOrderUpdate> &
    ServiceOrderExtensions;
  /** Long repairs split into stages, each with its own order. */
  repairJobs: CrudService<RepairJob, RepairJobCreate, RepairJobUpdate> & RepairJobExtensions;
  /** Plans of stages a new repair can start from. */
  repairTemplates: CrudService<RepairTemplate, RepairTemplateCreate, RepairTemplateUpdate>;
  maintenanceRules: CrudService<MaintenanceRule, MaintenanceRuleCreate, MaintenanceRuleUpdate>;
  maintenance: CrudService<MaintenanceDue, never, never> & MaintenanceExtensions;
  /** The customer portal: signed in with a link, not with the staff session. */
  portal: CrudService<PortalResource, never, never> & PortalExtensions;
  /** Visits customers ask for from the portal; the shop answers them. */
  appointments: CrudService<Appointment, never, never> & AppointmentExtensions;
  /** How the shop emails customers about their orders; the owner changes it. */
  customerNotices: CrudService<CustomerNoticeResource, never, never> & CustomerNoticeExtensions;
  /** The shop's reception assistant, with the shop's own Claude key. */
  assistant: CrudService<AssistantResource, never, never> & AssistantExtensions;
}
