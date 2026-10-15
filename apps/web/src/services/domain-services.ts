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
  createMaintenanceExtensions,
  createServiceOrderExtensions,
  createSessionExtensions,
  createVehicleExtensions,
  type MaintenanceExtensions,
  type ServiceOrderExtensions,
  type SessionExtensions,
  type VehicleExtensions,
} from './extensions';
import type { DomainServices } from './types';

import { coreServices, getFile, postForm } from '@/lib/services';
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
      session: createService<Session, never, never, SessionExtensions>(
        '/auth',
        createSessionExtensions
      ),
      customers: createService<Customer, CustomerCreate, CustomerUpdate>('/customers'),
      vehicles: createService<Vehicle, VehicleCreate, VehicleUpdate, VehicleExtensions>(
        '/vehicles',
        createVehicleExtensions(getFile)
      ),
      serviceTypes: createService<ServiceType, ServiceTypeCreate, ServiceTypeUpdate>(
        '/service-types'
      ),
      parts: createService<Part, PartCreate, PartUpdate>('/parts'),
      serviceOrders: createService<
        ServiceOrderSummary,
        ServiceOrderCreate,
        ServiceOrderUpdate,
        ServiceOrderExtensions
      >('/service-orders', createServiceOrderExtensions(postForm)),
      maintenanceRules: createService<
        MaintenanceRule,
        MaintenanceRuleCreate,
        MaintenanceRuleUpdate
      >('/maintenance-rules'),
      maintenance: createService<MaintenanceDue, never, never, MaintenanceExtensions>(
        '/maintenance',
        createMaintenanceExtensions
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
