/**
 * Domain Entity Types
 *
 * TypeScript types that mirror the API schemas. Domain services use these for
 * type-safe calls. Note the `?: T | undefined` shape: `exactOptionalPropertyTypes` is on.
 */

// ─── Session ───────────────────────────────────────────

export type StaffRole = 'owner' | 'front_desk' | 'mechanic';

/**
 * The signed-in staff member, the shop they are working in and their role there.
 * Mirrors `GET /auth/me`.
 */
export interface StaffProfile {
  user: { id: string; email: string; name: string };
  shop: { id: string; name: string; slug: string; currency: string };
  role: StaffRole;
}

/**
 * The session resource behind `/auth`. It has no CRUD of its own: `createService` needs an
 * entity with an id, and every real call lives in `createSessionExtensions`.
 */
export interface Session {
  id: string;
}

// ─── Customers ─────────────────────────────────────────

export type CustomerKind = 'person' | 'company';

/** Mirrors the API's Customer schema (`/customers`). */
export interface Customer {
  id: string;
  kind: CustomerKind;
  name: string;
  documentId: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  notifyOptIn: boolean;
  marketingOptIn: boolean;
  vehicleCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerCreate {
  kind: CustomerKind;
  name: string;
  documentId: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  notifyOptIn: boolean;
  marketingOptIn: boolean;
}

export type CustomerUpdate = Partial<CustomerCreate>;

// ─── Vehicles ──────────────────────────────────────────

export type VehicleType = 'car' | 'motorcycle' | 'truck' | 'van' | 'bus' | 'machinery' | 'other';

export type UsageUnit = 'km' | 'mi' | 'hours';

/** Mirrors the API's Vehicle schema (`/vehicles`). */
export interface Vehicle {
  id: string;
  customerId: string;
  customer: { id: string; name: string; phone: string | null };
  type: VehicleType;
  make: string;
  model: string;
  year: number | null;
  plate: string | null;
  vin: string | null;
  color: string | null;
  usageUnit: UsageUnit;
  currentOdometer: number;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface VehicleCreate {
  customerId: string;
  type: VehicleType;
  make: string;
  model: string;
  year: number | null;
  plate: string | null;
  vin: string | null;
  color: string | null;
  usageUnit: UsageUnit;
  currentOdometer: number;
  notes: string | null;
}

export type VehicleUpdate = Partial<VehicleCreate>;

// ─── Catalog ───────────────────────────────────────────

/** Mirrors the API's ServiceType schema (`/service-types`). */
export interface ServiceType {
  id: string;
  name: string;
  description: string | null;
  defaultLaborPrice: number;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceTypeCreate {
  name: string;
  description: string | null;
  defaultLaborPrice: number;
}

export type ServiceTypeUpdate = Partial<ServiceTypeCreate>;

/** Mirrors the API's Part schema (`/parts`). */
export interface Part {
  id: string;
  sku: string | null;
  name: string;
  brand: string | null;
  unitPrice: number;
  createdAt: string;
  updatedAt: string;
}

export interface PartCreate {
  sku: string | null;
  name: string;
  brand: string | null;
  unitPrice: number;
}

export type PartUpdate = Partial<PartCreate>;
