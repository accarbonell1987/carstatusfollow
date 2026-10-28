/**
 * Domain Entity Types
 *
 * TypeScript types that mirror the API schemas. Domain services use these for
 * type-safe calls. Note the `?: T | undefined` shape: `exactOptionalPropertyTypes` is on.
 */

// ─── Session ───────────────────────────────────────────

/** `front_desk` is the service advisor ("Asesor"). */
export type StaffRole = 'owner' | 'front_desk';

/**
 * A part of CarStatus the organization's plan in Corehub includes. `workshop` is the base
 * every plan has; the others are what the bigger plans add.
 */
export type PlanModule = 'workshop' | 'portal' | 'maintenance' | 'repairs';

/**
 * The signed-in staff member, the shop they are working in and their role there.
 * Mirrors `GET /auth/me`.
 */
export interface StaffProfile {
  user: { id: string; email: string; name: string };
  shop: { id: string; name: string; slug: string; currency: string; logoUrl: string | null };
  role: StaffRole;
  /** What the plan includes; screens outside it are hidden. */
  modules: PlanModule[];
}

/**
 * The session resource behind `/auth`. It has no CRUD of its own: `createService` needs an
 * entity with an id, and every real call lives in `createSessionExtensions`.
 */
export interface Session {
  id: string;
}

// ─── Shop ──────────────────────────────────────────────

/** Where the shop is, for the map in the customer portal. */
export interface ShopLocation {
  latitude: number;
  longitude: number;
}

/** What the owner tells customers about the shop: the portal, emails and the PDF show it. */
export interface ShopContact {
  name: string;
  slogan: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  location: ShopLocation | null;
}

/** Mirrors the body of `PUT /shop`. The name is the organization's, changed in Corehub. */
export interface ShopSettings extends Omit<ShopContact, 'name'> {
  currency: string;
  timezone: string;
}

/** Mirrors `GET /shop`. */
export interface Shop extends ShopSettings {
  name: string;
  /** Permanent public link; null when the shop has no logo. */
  logoUrl: string | null;
}

/** The resource behind `/shop`. Like Session, it has no CRUD; every call is an extension. */
export interface ShopResource {
  id: string;
}

/** The resource behind `/team`. Like Session, it has no CRUD; every call is an extension. */
export interface TeamResource {
  id: string;
}

/** The resource behind `/plan`. Like Session, it has no CRUD; every call is an extension. */
export interface PlanResource {
  id: string;
}

/** How much of a monthly cap the shop used (`GET /plan/usage`); `limit` null means uncapped. */
export interface PlanAllowance {
  used: number;
  limit: number | null;
  /** The first day of next month (YYYY-MM-DD), when the count starts over. */
  resetsOn: string;
}

export interface PlanUsage {
  orders: PlanAllowance;
}

/**
 * One person of the organization, as `GET /team` lists them. People are invited in Corehub;
 * CarStatus only picks their role here.
 */
export interface TeamMember {
  id: string;
  email: string;
  name: string | null;
  /** The organization's admin: always owner in CarStatus, so their role is not editable. */
  isAdmin: boolean;
  status: 'active' | 'pending' | 'suspended';
  /** Null when no CarStatus role was given, which signs in as front desk. */
  role: StaffRole | null;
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
  /** Where they stand with the shop, read from their orders and portal sessions. */
  activity: CustomerActivity;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerActivity {
  /** When their last order opened; cancelled orders are not visits. */
  lastVisitAt: string | null;
  /** How many of their orders are at the shop now. */
  ordersInShop: number;
  /** Whether they ever opened the customer portal. */
  hasUsedPortal: boolean;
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
  /** Where it stands with the shop, read from its orders. */
  activity: VehicleActivity;
  createdAt: string;
  updatedAt: string;
}

/** Order statuses while the vehicle is still at the shop: a finished one waits for pickup. */
export type InShopOrderStatus = 'received' | 'in_progress' | 'waiting_parts' | 'finished';

export interface VehicleActivity {
  /** When its last order opened; cancelled orders are not visits. */
  lastVisitAt: string | null;
  /** The order it is at the shop for now. */
  openOrder: { id: string; number: number; status: InShopOrderStatus } | null;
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

/** The resource behind `/nomenclators`: read-only, every call is an extension. */
export interface NomenclatorResource {
  id: string;
}

/** A nomenclator group as the API sends it: its 3-letter code and its states in order. */
export interface NomenclatorGroup {
  group: string;
  entries: { value: string; code: string; text: string }[];
}

/** The resource behind `/vehicle-catalog`. Like Session, it has no CRUD; every call is an extension. */
export interface VehicleCatalogResource {
  id: string;
}

/** What the make suggestions answer for: the vehicle's type and the text typed so far. */
export interface MakeSuggestionQuery {
  type: VehicleType;
  search: string;
}

export interface ModelSuggestionQuery extends MakeSuggestionQuery {
  make: string;
}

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

/** The resource behind `/catalog`. Like Shop, it has no CRUD; every call is an extension. */
export interface CatalogResource {
  id: string;
}

export interface StarterCatalogCount {
  added: number;
  skipped: number;
}

/** Mirrors `GET`/`POST /catalog/starter`: what loading the suggested catalog adds or skips. */
export interface StarterCatalogSummary {
  serviceTypes: StarterCatalogCount;
  parts: StarterCatalogCount;
  rules: StarterCatalogCount;
  repairTemplates: StarterCatalogCount;
}

// ─── Service orders ────────────────────────────────────

export type ServiceOrderStatus =
  'received' | 'in_progress' | 'waiting_parts' | 'finished' | 'delivered' | 'cancelled';

export type ServiceOrderItemKind = 'labor' | 'part';

/** A list row of `/service-orders`. */
export interface ServiceOrderSummary {
  id: string;
  number: number;
  status: ServiceOrderStatus;
  vehicle: { id: string; make: string; model: string; plate: string | null };
  customer: { id: string; name: string; phone: string | null };
  complaint: string | null;
  total: number;
  openedAt: string;
  updatedAt: string;
}

export interface ServiceOrderItem {
  id: string;
  kind: ServiceOrderItemKind;
  serviceTypeId: string | null;
  partId: string | null;
  description: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

/** Mirrors the API's ServiceOrder schema (`/service-orders/:id`). */
export interface ServiceOrder extends ServiceOrderSummary {
  /** Whether status changes email the customer. */
  notifyCustomer: boolean;
  odometerIn: number | null;
  diagnosis: string | null;
  notes: string | null;
  subtotal: number;
  tax: number;
  finishedAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
  items: ServiceOrderItem[];
}

/** One entry of `/service-orders/:id/status-history`; `from` is null when the order was opened. */
export interface ServiceOrderStatusChange {
  from: ServiceOrderStatus | null;
  to: ServiceOrderStatus;
  changedBy: { id: string; name: string } | null;
  at: string;
}

export interface ServiceOrderCreate {
  vehicleId: string;
  /** Left out, it follows the shop's setting. */
  notifyCustomer?: boolean | undefined;
  odometerIn: number | null;
  complaint: string | null;
  notes: string | null;
  /** What the shop wrote down at the counter, when it did. */
  intake?: ServiceOrderIntakeInput | undefined;
  /** The assistant's draft it opens from; the order keeps its text as the dictation. */
  intakeDraftId?: string | undefined;
}

/** How much fuel the vehicle came in with. */
export type FuelLevel = 'empty' | 'quarter' | 'half' | 'three_quarters' | 'full';

/** Dashboard lights checked at reception; mirrors the API's WARNING_LIGHTS. */
export type WarningLight =
  | 'check_engine'
  | 'oil'
  | 'battery'
  | 'brakes'
  | 'abs'
  | 'airbag'
  | 'temperature'
  | 'tire_pressure';

/** The zones of the top views (car, van, truck, motorcycle) where a prior damage is marked. */
export type DamageZone =
  | 'front_wheel'
  | 'front_bumper'
  | 'handlebar'
  | 'hood'
  | 'windshield'
  | 'fuel_tank'
  | 'roof'
  | 'front_left_fender'
  | 'front_right_fender'
  | 'front_left_door'
  | 'front_right_door'
  | 'rear_left_door'
  | 'rear_right_door'
  | 'seat'
  | 'left_side'
  | 'right_side'
  | 'cargo_left'
  | 'cargo_right'
  | 'cargo_top'
  | 'exhaust'
  | 'trunk'
  | 'rear_doors'
  | 'rear_wheel'
  | 'rear_bumper';

/** A damage marked on one zone, with what the advisor saw there (up to 200 characters). */
export interface DamageMark {
  zone: DamageZone;
  note: string;
}

/** What a person writes at the counter; each save replaces the record. */
export interface ServiceOrderIntakeInput {
  fuelLevel: FuelLevel | null;
  priorDamage: string | null;
  /** Left out, the record keeps none: the older free-text `priorDamage` still works. */
  damageZones?: DamageMark[] | undefined;
  belongings: string | null;
  warningLights: WarningLight[];
  observations: string | null;
}

/** Mirrors `/service-orders/:id/intake`. */
export interface ServiceOrderIntake extends ServiceOrderIntakeInput {
  /** Every record carries them, empty on orders from before the zones existed. */
  damageZones: DamageMark[];
  /** What the person dictated, when the reception agent filled it in. */
  transcript: string | null;
  source: 'manual' | 'ai';
  updatedBy: { id: string; name: string } | null;
  updatedAt: string;
}

export interface ServiceOrderUpdate {
  notifyCustomer?: boolean | undefined;
  odometerIn?: number | null | undefined;
  complaint?: string | null | undefined;
  diagnosis?: string | null | undefined;
  notes?: string | null | undefined;
  tax?: number | undefined;
}

// ─── Customer notices ──────────────────────────────────

/** The statuses an email can tell the customer about; mirrors the API's NOTICE_STATUSES. */
export type NoticeStatus = Extract<
  ServiceOrderStatus,
  'received' | 'in_progress' | 'waiting_parts' | 'finished'
>;

/** Mirrors `/customer-notices/settings`. */
export interface CustomerNoticeSettings {
  /** Where each new order's "Avisar al cliente" starts. */
  isOnByDefault: boolean;
  /** Status changes that email the customer on their own. */
  statuses: NoticeStatus[];
}

/** A note someone left in the order's log; mirrors `/service-orders/:id/log-notes`. */
export interface OrderLogNote {
  id: string;
  /** Null once the person is no longer in the shop's records. */
  author: { id: string; name: string } | null;
  text: string;
  createdAt: string;
  /** Set when the text changed after it was written. */
  editedAt: string | null;
}

/** An email the customer got about an order; mirrors `/service-orders/:id/notices`. */
export interface CustomerNotice {
  id: string;
  status: NoticeStatus;
  trigger: 'auto' | 'manual';
  recipient: string;
  sentBy: { id: string; name: string } | null;
  createdAt: string;
}

/** The notice settings are one resource per shop, not a collection. */
export interface CustomerNoticeResource {
  id: string;
}

/** Catalog references fill in description and price when they are left out. */
export interface ServiceOrderItemCreate {
  kind: ServiceOrderItemKind;
  serviceTypeId?: string | null | undefined;
  partId?: string | null | undefined;
  description?: string | null | undefined;
  quantity: number;
  unitPrice?: number | undefined;
}

export interface ServiceOrderItemUpdate {
  description?: string | undefined;
  quantity?: number | undefined;
  unitPrice?: number | undefined;
}

// ─── Repair jobs ───────────────────────────────────────

export type RepairJobStatus = 'active' | 'on_hold' | 'finished' | 'cancelled';

export type RepairStageState = 'pending' | 'in_progress' | 'waiting_parts' | 'done' | 'skipped';

/** One step of a repair; its state follows its order, which the API reads for us. */
export interface RepairStage {
  id: string;
  position: number;
  title: string;
  customerNote: string | null;
  isExternal: boolean;
  estimatedAmount: number | null;
  /** A calendar day, "2026-10-30". */
  estimatedEndDate: string | null;
  isSkipped: boolean;
  state: RepairStageState;
  order: {
    id: string;
    number: number;
    status: ServiceOrderStatus;
    total: number;
    laborTotal: number;
    partsTotal: number;
    openedAt: string;
    finishedAt: string | null;
  } | null;
}

/** Mirrors the API's RepairJob schema (`/repair-jobs`): list rows carry everything. */
export interface RepairJob {
  id: string;
  number: number;
  status: RepairJobStatus;
  vehicle: { id: string; make: string; model: string; plate: string | null };
  customer: { id: string; name: string; phone: string | null };
  title: string;
  summary: string | null;
  estimatedEndDate: string | null;
  areCostsVisible: boolean;
  holdReason: string | null;
  currentStageId: string | null;
  progress: { done: number; total: number; percent: number };
  costs: { estimated: number; spent: number; labor: number; parts: number };
  startedAt: string;
  finishedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
  stages: RepairStage[];
}

export interface RepairStageCreate {
  title: string;
  customerNote?: string | null | undefined;
  isExternal?: boolean | undefined;
  estimatedAmount?: number | null | undefined;
  estimatedEndDate?: string | null | undefined;
}

export type RepairStageUpdate = Partial<RepairStageCreate> & { isSkipped?: boolean | undefined };

export interface RepairJobCreate {
  vehicleId: string;
  title: string;
  summary?: string | null | undefined;
  estimatedEndDate?: string | null | undefined;
  areCostsVisible?: boolean | undefined;
  stages: RepairStageCreate[];
}

/** A stage a repair opened from a template starts with. Mirrors the API's RepairTemplate. */
export interface RepairTemplateStage {
  title: string;
  customerNote: string | null;
  isExternal: boolean;
  estimatedAmount: number | null;
}

/** A plan of stages the shop reuses (`/repair-templates`). */
export interface RepairTemplate {
  id: string;
  /** Also the title a repair opened from it starts with. */
  name: string;
  summary: string | null;
  stages: RepairTemplateStage[];
  createdAt: string;
  updatedAt: string;
}

export interface RepairTemplateCreate {
  name: string;
  summary: string | null;
  stages: Omit<RepairStageCreate, 'estimatedEndDate'>[];
}

/** Stages, when sent, replace the whole list. */
export type RepairTemplateUpdate = Partial<RepairTemplateCreate>;

export interface RepairJobUpdate {
  title?: string | undefined;
  summary?: string | null | undefined;
  estimatedEndDate?: string | null | undefined;
  areCostsVisible?: boolean | undefined;
  /** A reason pauses the repair; null resumes it. */
  holdReason?: string | null | undefined;
  isCancelled?: boolean | undefined;
}

/** The suggested shots of an order; mirrors the API's PHOTO_SLOTS. */
export type PhotoSlot = 'front' | 'rear' | 'left' | 'right' | 'dashboard';

/** A photo of an order or of a vehicle: the API sends both with the same shape. */
export interface Photo {
  id: string;
  contentType: string;
  sizeBytes: number;
  caption: string | null;
  /** The vehicle's cover, shown in lists and in the portal; always false for order photos. */
  isCover: boolean;
  /** The suggested shot it covers; always null for vehicle photos. */
  slot: PhotoSlot | null;
  /** The part of the vehicle it shows, tagged at upload; always null for vehicle photos. */
  zone: DamageZone | null;
  /** Signed link that expires; reload the list to get fresh ones. */
  url: string;
  /** Signed link to the small copy grids show; null for photos uploaded before thumbnails. */
  thumbnailUrl: string | null;
  createdAt: string;
}

// ─── Maintenance ───────────────────────────────────────

/** Mirrors the API's MaintenanceRule schema (`/maintenance-rules`). */
export interface MaintenanceRule {
  id: string;
  serviceType: { id: string; name: string };
  /** null: every vehicle type without a plan of its own. */
  vehicleType: VehicleType | null;
  everyDistance: number | null;
  everyMonths: number | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MaintenanceRuleCreate {
  serviceTypeId: string;
  vehicleType: VehicleType | null;
  everyDistance: number | null;
  everyMonths: number | null;
  active: boolean;
}

export type MaintenanceRuleUpdate = Partial<MaintenanceRuleCreate>;

export type MaintenanceDueStatus = 'overdue' | 'due' | 'upcoming';

/** attention: overdue and due, not postponed. The call list. */
export type MaintenanceDueView = 'attention' | 'upcoming' | 'snoozed' | 'all';

/** Mirrors the API's MaintenanceDue schema (`/maintenance/due`). Dates are "YYYY-MM-DD". */
export interface MaintenanceDue {
  id: string;
  status: MaintenanceDueStatus;
  vehicle: {
    id: string;
    make: string;
    model: string;
    plate: string | null;
    usageUnit: UsageUnit;
    currentOdometer: number;
  };
  customer: { id: string; name: string; phone: string | null; notifyOptIn: boolean };
  serviceType: { id: string; name: string };
  ruleId: string | null;
  /** null: the shop added the service to the vehicle without knowing when it was last done. */
  lastDoneAt: string | null;
  lastDoneOdometer: number | null;
  dueOdometer: number | null;
  dueDate: string | null;
  /** Negative once passed. */
  distanceLeft: number | null;
  daysLeft: number | null;
  snoozed: boolean;
  snoozedUntil: string | null;
}

export interface MaintenanceDueQuery {
  view: MaintenanceDueView;
  vehicleId?: string | undefined;
  page: number;
  pageSize: number;
}

/** Where the rule a vehicle follows comes from: its own, its type's or every vehicle's. */
export type MaintenanceRuleScope = 'vehicle' | 'vehicleType' | 'shop';

/** One service a vehicle follows. Mirrors the API's VehiclePlan item. */
export interface VehiclePlanItem {
  serviceType: { id: string; name: string };
  /** null for a reminder whose rule no longer applies. */
  rule: {
    id: string;
    scope: MaintenanceRuleScope;
    vehicleType: VehicleType | null;
    everyDistance: number | null;
    everyMonths: number | null;
  } | null;
  /** null until an order with the service finishes or the shop says when it was last done. */
  due: MaintenanceDue | null;
}

/** `/maintenance/vehicles/{id}/plan`: reminders first, most urgent first. */
export interface VehiclePlan {
  items: VehiclePlanItem[];
  /** Services the shop took off this vehicle, so they can be put back. */
  excluded: { serviceType: { id: string; name: string }; ruleId: string }[];
}

/** When a service was last done, "YYYY-MM-DD"; null when the shop does not know. */
export type LastDone = { on: string; odometer: number | null } | null;

export interface VehicleServiceSave {
  everyDistance: number | null;
  everyMonths: number | null;
  /** Left out: the reminder stays as it is. */
  lastDone?: LastDone | undefined;
}

/** How close a reminder must be to count as due. */
export interface MaintenanceSettings {
  timezone: string;
  reminderDistanceWindow: number;
  reminderDaysWindow: number;
}

export type MaintenanceSettingsUpdate = Pick<
  MaintenanceSettings,
  'reminderDistanceWindow' | 'reminderDaysWindow'
>;

// ─── Feedback ──────────────────────────────────────────

/** What someone tells the people behind CarStatus; mirrors the API's FEEDBACK_KINDS. */
export type FeedbackKind = 'problem' | 'idea' | 'praise';

/** The form staff and customers fill in; the screenshot is already shrunk to JPEG. */
export interface FeedbackInput {
  kind: FeedbackKind;
  message: string;
  /** The path of the screen they were on. */
  page: string;
  screenshot: Blob | null;
}

/** Mirrors `POST /feedback` and `POST /portal/feedback`. */
export interface FeedbackReceipt {
  id: string;
  createdAt: string;
}

/** The resource behind `/feedback`: send only, the backoffice reads them. */
export interface FeedbackResource {
  id: string;
}

// ─── Customer portal ───────────────────────────────────

/** The resource behind `/portal`. Like Session, it has no CRUD; every call is an extension. */
export interface PortalResource {
  id: string;
}

/** A link the shop sends the customer; opening it signs them in to the portal. */
export interface PortalLinkShare {
  url: string;
  expiresAt: string;
}

/** What a QR sticker points to, shown before the customer signs in. */
export interface VehicleCodeSummary {
  shop: Pick<Shop, 'name' | 'logoUrl'>;
  vehicle: { make: string; model: string };
  /** Whether the shop has an email to send the link to. */
  emailOnFile: boolean;
}

export interface PortalSessionToken {
  accessToken: string;
  expiresAt: string;
}

/** An order as its customer sees it: no internal notes. */
export type PortalOrder = Pick<
  ServiceOrder,
  | 'id'
  | 'number'
  | 'status'
  | 'complaint'
  | 'diagnosis'
  | 'odometerIn'
  | 'items'
  | 'subtotal'
  | 'tax'
  | 'total'
  | 'openedAt'
  | 'finishedAt'
  | 'deliveredAt'
>;

export interface PortalVehicle {
  id: string;
  type: VehicleType;
  make: string;
  model: string;
  year: number | null;
  plate: string | null;
  usageUnit: UsageUnit;
  currentOdometer: number;
  /** Short-lived link to the vehicle's cover photo; null when it has none. */
  coverPhotoUrl: string | null;
  /** The visit in progress, or one finished and waiting to be picked up. */
  currentOrder: Pick<PortalOrder, 'id' | 'number' | 'status' | 'openedAt'> | null;
  /** A long repair still in the shop, active or on hold. */
  currentRepair:
    | (Pick<PortalRepair, 'id' | 'number' | 'title' | 'status' | 'progress' | 'currentStageId'> & {
        currentStageTitle: string | null;
      })
    | null;
}

/** One stage as the customer sees it; amounts are null when the shop hides the costs. */
export interface PortalRepairStage {
  id: string;
  position: number;
  title: string;
  customerNote: string | null;
  isExternal: boolean;
  /** A calendar day, "2026-10-30". */
  estimatedEndDate: string | null;
  state: RepairStageState;
  order: { id: string; number: number; finishedAt: string | null } | null;
  estimatedAmount: number | null;
  spent: number | null;
}

/** Mirrors the API's PortalRepair: cancelled repairs never reach the portal. */
export interface PortalRepair {
  id: string;
  number: number;
  title: string;
  summary: string | null;
  status: Exclude<RepairJobStatus, 'cancelled'>;
  holdReason: string | null;
  estimatedEndDate: string | null;
  startedAt: string;
  finishedAt: string | null;
  currentStageId: string | null;
  progress: RepairJob['progress'];
  /** Null when the shop chose not to show costs. */
  costs: { estimated: number; spent: number } | null;
  stages: PortalRepairStage[];
}

/** Mirrors `GET /portal/me`. */
export interface PortalOverview {
  shop: Omit<Shop, 'timezone'>;
  customer: { name: string };
  vehicles: PortalVehicle[];
}

export type PortalUpcomingService = Pick<
  MaintenanceDue,
  'id' | 'status' | 'serviceType' | 'dueOdometer' | 'dueDate' | 'distanceLeft' | 'daysLeft'
>;

/** Mirrors `GET /portal/vehicles/:id`. */
export interface PortalVehicleDetail {
  vehicle: PortalVehicle;
  orders: PortalOrder[];
  /** Newest first. */
  repairs: PortalRepair[];
  upcoming: PortalUpcomingService[];
}

// ─── Appointments ──────────────────────────────────────

export type AppointmentStatus = 'requested' | 'confirmed' | 'declined' | 'cancelled';

/** The part of the day the customer prefers; the shop picks the exact time. */
export type AppointmentSlot = 'morning' | 'afternoon';

/** pending: waiting for an answer. upcoming: confirmed for today or later. past: the rest. */
export type AppointmentView = 'pending' | 'upcoming' | 'past';

/** Mirrors the API's Appointment schema (`/appointments`). */
export interface Appointment {
  id: string;
  status: AppointmentStatus;
  customer: { id: string; name: string; phone: string | null; email: string | null };
  vehicle: { id: string; make: string; model: string; plate: string | null };
  serviceType: { id: string; name: string } | null;
  reason: string | null;
  /** "YYYY-MM-DD" in the shop calendar. */
  preferredDate: string;
  preferredSlot: AppointmentSlot;
  scheduledAt: string | null;
  shopMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AppointmentQuery {
  view: AppointmentView;
  page: number;
  pageSize: number;
}

export interface AppointmentConfirmation {
  scheduledAt: string;
  message: string | null;
}

/** An appointment as its customer sees it. */
export type PortalAppointment = Omit<Appointment, 'customer'>;

/** Mirrors `GET /portal/appointments`: theirs, and the days they can ask for now. */
export interface PortalAppointments {
  appointments: PortalAppointment[];
  earliestDate: string;
  latestDate: string;
}

export interface AppointmentRequest {
  vehicleId: string;
  serviceTypeId: string | null;
  reason: string | null;
  preferredDate: string;
  preferredSlot: AppointmentSlot;
}

/** An order in a vehicle's timeline, with how the vehicle came in. */
export interface TimelineOrder extends ServiceOrder {
  intake: ServiceOrderIntake | null;
}

/** A part the vehicle used over its finished visits, added up. */
export interface SupplyUse {
  partId: string | null;
  description: string;
  quantity: number;
  orderCount: number;
  spent: number;
  lastUsedAt: string;
}

/** Mirrors `/vehicles/:id/timeline`. */
export interface VehicleTimeline {
  /** Newest first, cancelled ones left out. */
  orders: TimelineOrder[];
  /** Null when the plan has no repairs. */
  repairs: RepairJob[] | null;
  /** Null when the plan has no maintenance reminders. */
  upcoming: MaintenanceDue[] | null;
  totals: {
    visitCount: number;
    spent: number;
    labor: number;
    parts: number;
    firstVisitAt: string | null;
    lastVisitAt: string | null;
  };
  supplies: SupplyUse[];
}

/** The vehicle list filters on top of page and search; bounds are inclusive. */
export interface VehicleFilters {
  type?: VehicleType | undefined;
  yearMin?: number | undefined;
  yearMax?: number | undefined;
  odometerMin?: number | undefined;
  odometerMax?: number | undefined;
  /** ISO instant: only vehicles with an order opened since then. */
  visitedSince?: string | undefined;
}

// ─── Reception assistant ───────────────────────────────

/** The assistant's settings are one resource per shop, not a collection. */
export interface AssistantResource {
  id: string;
}

/** Mirrors `/assistant/settings`: the key itself never leaves the API. */
export interface AssistantSettings {
  isConfigured: boolean;
  /** The key's last characters, so the owner can tell which one is loaded. */
  keyHint: string | null;
  instructions: string | null;
  vocabulary: string | null;
  transcription: TranscriptionSettings;
  speech: SpeechSettings;
  /** Who completes the reception and the dictations. */
  reception: LanguageSettings;
  /** Who summarizes histories and answers questions about them. */
  summary: LanguageSettings;
  /** The shop's DeepSeek account; the key never comes back. */
  deepseek: { isConfigured: boolean; keyHint: string | null };
  updatedAt: string | null;
}

/** The language models the shop can pick for the assistant's text work. */
export type LanguageProvider = 'claude' | 'openai' | 'deepseek';

/** Which language model does one of the assistant's text tasks. */
export interface LanguageSettings {
  provider: LanguageProvider;
  /** Null uses the provider's default. */
  model: string | null;
  /** The provider has a key: Claude's, the voice section's OpenAI key, or DeepSeek's. */
  isConfigured: boolean;
}

/** Who reads summaries aloud: the phone's own voice, or a provider with the shop's key. */
export type SpeechProvider = 'browser' | 'openai';

export interface SpeechSettings {
  provider: SpeechProvider;
  /** A provider other than the phone, with a key: the API reads summaries aloud. */
  isConfigured: boolean;
  keyHint: string | null;
  /** Null uses the provider's default. */
  voice: string | null;
  /** Same provider as voice notes and no key of its own: it uses that one. */
  usesTranscriptionKey: boolean;
}

/** Who turns voice notes into text: the phone itself, or a provider with the shop's key. */
export type TranscriptionProvider = 'browser' | 'openai' | 'deepgram';

export interface TranscriptionSettings {
  provider: TranscriptionProvider;
  /** A provider other than the phone, with its key: voice notes can be sent. */
  isConfigured: boolean;
  keyHint: string | null;
  /** Null runs the provider's default. */
  model: string | null;
}

/** The fields the person can change in a draft before opening the order. */
export type CorrectableField =
  | 'vehicle'
  | 'odometer'
  | 'complaint'
  | 'items'
  | 'fuelLevel'
  | 'warningLights'
  | 'priorDamage'
  | 'belongings'
  | 'observations';

/** Mirrors `/assistant/usage`: what the assistant did for the shop over a period. */
export interface AssistantUsage {
  since: string;
  drafts: number;
  /** Drafts an order was opened from. */
  opened: number;
  withVoice: number;
  withPhotos: number;
  /** Opened drafts already compared with their order (15 minutes after opening). */
  reviewed: number;
  /** Reviewed drafts opened without changing anything. */
  unchanged: number;
  /** Most changed first. */
  corrections: { field: CorrectableField; count: number }[];
  medianSecondsToOrder: number | null;
  /** Each task's calls, one entry per task and model, the most used first. */
  byTask: TaskModelUsage[];
  /** Every task added up. */
  tokens: TokenTotals;
}

/** The assistant's tasks that call a language model. */
export type AssistantTask = 'reception' | 'diagnosis' | 'summary' | 'question' | 'chat';

export interface TokenTotals {
  input: number;
  output: number;
  cacheRead: number;
}

export interface TaskModelUsage {
  task: AssistantTask;
  /** Null for a model id none of the listed providers uses. */
  provider: LanguageProvider | null;
  model: string;
  runs: number;
  tokens: TokenTotals;
}

/** A field left out stays as it was, so each section sends only its own; null removes a key. */
export interface AssistantSettingsUpdate {
  apiKey?: string | null | undefined;
  instructions?: string | null | undefined;
  vocabulary?: string | null | undefined;
  /** Changing it drops the old provider's key. */
  transcriptionProvider?: TranscriptionProvider | undefined;
  transcriptionKey?: string | null | undefined;
  transcriptionModel?: string | null | undefined;
  speechProvider?: SpeechProvider | undefined;
  speechKey?: string | null | undefined;
  speechVoice?: string | null | undefined;
  /** Changing it drops the old provider's model. */
  receptionProvider?: LanguageProvider | undefined;
  receptionModel?: string | null | undefined;
  /** Changing it drops the old provider's model. */
  summaryProvider?: LanguageProvider | undefined;
  summaryModel?: string | null | undefined;
  deepseekKey?: string | null | undefined;
}

/** A thing an answer of the shop assistant points at, so the person can open it. */
export interface AssistantMessageLink {
  kind: 'order' | 'vehicle' | 'customer';
  id: string;
  label: string;
}

export type AssistantActionKind =
  'order_status' | 'log_note' | 'appointment_confirmation' | 'appointment_decline';

/** Pending until the person confirms (done), dismisses it, or the endpoint refuses (failed). */
export type AssistantActionStatus = 'pending' | 'done' | 'dismissed' | 'failed';

/** Something the assistant proposes; nothing runs until the person confirms it on its card. */
export interface AssistantAction {
  id: string;
  kind: AssistantActionKind;
  status: AssistantActionStatus;
  /** One line for the card, e.g. "Pasar la orden #8 a En trabajo". */
  summary: string;
  detail: string | null;
  target: { orderId?: string; orderNumber?: number; appointmentId?: string };
  payload: {
    status?: ServiceOrderStatus;
    text?: string;
    scheduledAt?: string;
    message?: string | null;
  };
  error: string | null;
}

/** What the web records after a card is acted on (PATCH …/actions/:actionId). */
export interface AssistantActionUpdate {
  status: 'done' | 'dismissed' | 'failed';
  /** Why the endpoint refused it; at most 300 characters. */
  error?: string;
}

/** One turn of a chat with the shop assistant: what the person asked or what it answered. */
export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  links: AssistantMessageLink[];
  /** What the assistant proposes in this answer; empty when it proposes nothing. */
  actions: AssistantAction[];
  createdAt: string;
}

/** A chat the person keeps with the shop assistant; each person sees only their own. */
export interface AssistantConversation {
  id: string;
  /** Null until the API names it; see `conversationTitle`. */
  title: string | null;
  updatedAt: string;
}

/** The fields the assistant may have guessed rather than been told. */
export type InferableField =
  | 'vehicle'
  | 'odometer'
  | 'complaint'
  | 'fuelLevel'
  | 'priorDamage'
  | 'belongings'
  | 'warningLights'
  | 'observations'
  | 'items';

export interface IntakeProposalItem {
  kind: ServiceOrderItemKind;
  serviceTypeId: string | null;
  partId: string | null;
  description: string;
  quantity: number;
  /** The catalog's price; null for something new, which the person prices. */
  unitPrice: number | null;
}

/** Mirrors the API's IntakeProposal: references checked, prices from the catalog. */
export interface IntakeProposal {
  vehicle: { id: string; make: string; model: string; plate: string | null } | null;
  /** What it read about a vehicle the shop does not have yet. */
  vehicleHint: {
    plate: string | null;
    make: string | null;
    model: string | null;
    year: number | null;
    type: VehicleType | null;
  } | null;
  odometer: number | null;
  complaint: string | null;
  notes: string | null;
  intake: ServiceOrderIntakeInput;
  items: IntakeProposalItem[];
  repairTemplate: { id: string; name: string } | null;
  questions: string[];
  inferredFields: InferableField[];
}

/**
 * What the person already typed in the reception form, as the API takes it with a draft: the
 * names and shapes of the draft's own answer, with only the fields that are filled.
 */
export interface IntakeFormState {
  complaint?: string;
  odometer?: number;
  intake?: {
    fuelLevel?: FuelLevel;
    warningLights?: WarningLight[];
    damageZones?: DamageMark[];
    priorDamage?: string;
    belongings?: string;
    observations?: string;
  };
}

export type DiagnosisFindingSeverity = 'urgent' | 'soon' | 'monitor';

/** An item the assistant suggests for a diagnosis, shaped like an order's own: ready to add. */
export interface DiagnosisSuggestedItem {
  kind: ServiceOrderItemKind;
  serviceTypeId: string | null;
  partId: string | null;
  description: string;
  quantity: number;
  /** The catalog's price, never the model's. */
  unitPrice: number;
  /** Which finding it fixes. */
  reason: string;
}

/** Mirrors the API's DiagnosisSuggestion: the text for the order and what the mechanic found. */
export interface DiagnosisSuggestion {
  diagnosis: string;
  findings: { description: string; severity: DiagnosisFindingSeverity }[];
  suggestedItems: DiagnosisSuggestedItem[];
}

export interface IntakeDraft {
  id: string;
  /** What the person typed. */
  text: string;
  /** What their voice note said, when they recorded one. */
  transcript: string | null;
  photoCount: number;
  proposal: IntakeProposal;
  createdAt: string;
}

/** A voice note to listen to again: a signed link, valid for a short while. */
export interface VoiceNote {
  url: string;
  contentType: string;
}

/** Mirrors `/vehicles/{id}/questions`: an answer from the history, with the orders it cites. */
export interface VehicleAnswer {
  question: string;
  answer: string;
  orders: { id: string; number: number; openedAt: string }[];
}

/** Mirrors `/vehicles/{id}/summary`: what the assistant says about the vehicle's history. */
export interface VehicleSummary {
  id: string;
  vehicleId: string;
  text: string;
  /** Things worth a look, at most four. */
  alerts: string[];
  /** False once the history changed after it was written. */
  isCurrent: boolean;
  hasAudio: boolean;
  createdAt: string;
}
