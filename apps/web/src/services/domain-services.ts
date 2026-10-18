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
  createAccountExtensions,
  createAppointmentExtensions,
  createCatalogExtensions,
  createCustomerExtensions,
  createDashboardExtensions,
  createMaintenanceExtensions,
  createShopExtensions,
  createPortalExtensions,
  createRepairJobExtensions,
  createServiceOrderExtensions,
  createSessionExtensions,
  createStaffExtensions,
  createVehicleCatalogExtensions,
  createVehicleExtensions,
  type AccountExtensions,
  type AppointmentExtensions,
  type CatalogExtensions,
  type CustomerExtensions,
  type DashboardExtensions,
  type MaintenanceExtensions,
  type ShopExtensions,
  type PortalExtensions,
  type RepairJobExtensions,
  type ServiceOrderExtensions,
  type SessionExtensions,
  type StaffExtensions,
  type VehicleCatalogExtensions,
  type VehicleExtensions,
} from './extensions';
import type { DomainServices } from './types';

import { coreServices, getFile, portalClient, postForm } from '@/lib/services';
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
      serviceTypes: createService<ServiceType, ServiceTypeCreate, ServiceTypeUpdate>(
        '/service-types'
      ),
      parts: createService<Part, PartCreate, PartUpdate>('/parts'),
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
      staff: createService<StaffMember, StaffMemberCreate, StaffMemberUpdate, StaffExtensions>(
        '/staff',
        createStaffExtensions
      ),
      account: createService<Account, never, never, AccountExtensions>(
        '/account',
        createAccountExtensions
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
