/**
 * Domain Services Types
 *
 * Shared type definitions for the domain services layer.
 */
import type { CrudService } from '@core/core/services';

import type {
  CustomerExtensions,
  MaintenanceExtensions,
  PortalExtensions,
  ServiceOrderExtensions,
  SessionExtensions,
  VehicleExtensions,
} from './extensions';

import type {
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
  ServiceOrderCreate,
  ServiceOrderSummary,
  ServiceOrderUpdate,
  ServiceType,
  ServiceTypeCreate,
  ServiceTypeUpdate,
  Session,
  Vehicle,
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
  session: CrudService<Session, never, never> & SessionExtensions;
  customers: CrudService<Customer, CustomerCreate, CustomerUpdate> & CustomerExtensions;
  vehicles: CrudService<Vehicle, VehicleCreate, VehicleUpdate> & VehicleExtensions;
  serviceTypes: CrudService<ServiceType, ServiceTypeCreate, ServiceTypeUpdate>;
  parts: CrudService<Part, PartCreate, PartUpdate>;
  serviceOrders: CrudService<ServiceOrderSummary, ServiceOrderCreate, ServiceOrderUpdate> &
    ServiceOrderExtensions;
  maintenanceRules: CrudService<MaintenanceRule, MaintenanceRuleCreate, MaintenanceRuleUpdate>;
  maintenance: CrudService<MaintenanceDue, never, never> & MaintenanceExtensions;
  /** The customer portal: signed in with a link, not with the staff session. */
  portal: CrudService<PortalResource, never, never> & PortalExtensions;
}
