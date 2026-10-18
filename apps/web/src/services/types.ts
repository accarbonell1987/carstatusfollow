/**
 * Domain Services Types
 *
 * Shared type definitions for the domain services layer.
 */
import type { CrudService } from '@core/core/services';

import type {
  AccountExtensions,
  AppointmentExtensions,
  CatalogExtensions,
  CustomerExtensions,
  DashboardExtensions,
  MaintenanceExtensions,
  PortalExtensions,
  RepairJobExtensions,
  ServiceOrderExtensions,
  SessionExtensions,
  StaffExtensions,
  ShopExtensions,
  VehicleCatalogExtensions,
  VehicleExtensions,
} from './extensions';

import type {
  Account,
  Appointment,
  CatalogResource,
  Customer,
  CustomerCreate,
  CustomerUpdate,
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
  StaffMember,
  StaffMemberCreate,
  StaffMemberUpdate,
  ShopResource,
  Vehicle,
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
  customers: CrudService<Customer, CustomerCreate, CustomerUpdate> & CustomerExtensions;
  vehicles: CrudService<Vehicle, VehicleCreate, VehicleUpdate> & VehicleExtensions;
  /** Make and model suggestions for the vehicle form; the form still takes any text. */
  vehicleCatalog: CrudService<VehicleCatalogResource, never, never> & VehicleCatalogExtensions;
  serviceTypes: CrudService<ServiceType, ServiceTypeCreate, ServiceTypeUpdate>;
  parts: CrudService<Part, PartCreate, PartUpdate>;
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
  /** The shop's team; only owners may call it. */
  staff: CrudService<StaffMember, StaffMemberCreate, StaffMemberUpdate> & StaffExtensions;
  /** The signed-in person's own name, email and password. */
  account: CrudService<Account, never, never> & AccountExtensions;
}
