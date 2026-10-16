export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown
  ) {
    super(message);
    this.name = this.constructor.name;
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string, id: string) {
    super(404, 'NOT_FOUND', `${resource} with id '${id}' not found`);
  }
}

export class ConflictError extends AppError {
  constructor(resource: string, field: string, value: string) {
    super(409, 'CONFLICT', `${resource} with ${field} '${value}' already exists`);
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: unknown) {
    super(400, 'VALIDATION_ERROR', message, details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Unauthorized') {
    super(401, 'UNAUTHORIZED', message);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Forbidden') {
    super(403, 'FORBIDDEN', message);
  }
}

export class InternalError extends AppError {
  constructor(message = 'Internal server error') {
    super(500, 'INTERNAL_ERROR', message);
  }
}

// ─── Auth ──────────────────────────────────────────────
// Distinct codes so the web can tell the user what to do without parsing messages.

export class InvalidCredentialsError extends AppError {
  constructor() {
    super(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }
}

export class InvalidRefreshTokenError extends AppError {
  constructor() {
    super(401, 'INVALID_REFRESH_TOKEN', 'Refresh token is invalid or expired');
  }
}

export class NoShopAccessError extends AppError {
  constructor() {
    super(403, 'NO_SHOP_ACCESS', 'User is not a member of any shop');
  }
}

// ─── Customers and vehicles ────────────────────────────

export class CustomerHasVehiclesError extends AppError {
  constructor() {
    super(409, 'CUSTOMER_HAS_VEHICLES', 'Customer still has vehicles; move or delete them first');
  }
}

export class PlateTakenError extends AppError {
  constructor(plate: string) {
    super(409, 'PLATE_TAKEN', `Another vehicle already has plate ${plate}`);
  }
}

export class VinTakenError extends AppError {
  constructor(vin: string) {
    super(409, 'VIN_TAKEN', `Another vehicle already has VIN ${vin}`);
  }
}

// ─── Catalog ───────────────────────────────────────────

export class ServiceTypeNameTakenError extends AppError {
  constructor(name: string) {
    super(409, 'SERVICE_TYPE_NAME_TAKEN', `Another service type is already called ${name}`);
  }
}

export class PartSkuTakenError extends AppError {
  constructor(sku: string) {
    super(409, 'PART_SKU_TAKEN', `Another part already has code ${sku}`);
  }
}

// ─── Service orders ────────────────────────────────────

export class InvalidStatusChangeError extends AppError {
  constructor(from: string, to: string) {
    super(409, 'INVALID_STATUS_CHANGE', `An order cannot go from ${from} to ${to}`);
  }
}

export class OrderLockedError extends AppError {
  constructor() {
    super(409, 'ORDER_LOCKED', 'The order is finished, delivered or cancelled; reopen it first');
  }
}

export class OrderNotDeletableError extends AppError {
  constructor() {
    super(409, 'ORDER_NOT_DELETABLE', 'Only orders still received or cancelled can be deleted');
  }
}

export class VehicleHasOrdersError extends AppError {
  constructor() {
    super(409, 'VEHICLE_HAS_ORDERS', 'Vehicle has service orders; its history cannot be deleted');
  }
}

export class CustomerHasOrdersError extends AppError {
  constructor() {
    super(
      409,
      'CUSTOMER_HAS_ORDERS',
      'Customer has service orders; their history cannot be deleted'
    );
  }
}

// ─── Photos ────────────────────────────────────────────

export class PhotoTypeNotAllowedError extends AppError {
  constructor(contentType: string) {
    super(415, 'PHOTO_TYPE_NOT_ALLOWED', `Photos must be JPEG, PNG or WebP, not ${contentType}`);
  }
}

export class PhotoTooLargeError extends AppError {
  constructor(maxBytes: number) {
    super(413, 'PHOTO_TOO_LARGE', `Photos can be at most ${String(maxBytes)} bytes`);
  }
}

export class PhotoLimitReachedError extends AppError {
  constructor(limit: number) {
    super(409, 'PHOTO_LIMIT_REACHED', `There can be at most ${String(limit)} photos here`, {
      limit,
    });
  }
}

export class VehiclePhotoRequiredError extends AppError {
  constructor() {
    super(400, 'VEHICLE_PHOTO_REQUIRED', 'A vehicle is registered with at least one photo');
  }
}

export class LastVehiclePhotoError extends AppError {
  constructor() {
    super(409, 'LAST_VEHICLE_PHOTO', 'A vehicle keeps at least one photo; add another first');
  }
}

export class PhotoStorageUnavailableError extends AppError {
  constructor() {
    super(503, 'PHOTO_STORAGE_UNAVAILABLE', 'Photo storage is not configured on this server');
  }
}

// ─── Maintenance ───────────────────────────────────────

export class MaintenanceRuleScopeTakenError extends AppError {
  constructor() {
    super(
      409,
      'MAINTENANCE_RULE_SCOPE_TAKEN',
      'Another rule already covers this service for that vehicle type'
    );
  }
}

export class MaintenanceRuleNoIntervalError extends AppError {
  constructor() {
    super(
      400,
      'MAINTENANCE_RULE_NO_INTERVAL',
      'A rule needs a distance, a number of months, or both'
    );
  }
}

// ─── Customer portal ───────────────────────────────────

export class PortalLinkInvalidError extends AppError {
  constructor() {
    super(401, 'PORTAL_LINK_INVALID', 'The portal link is invalid or expired');
  }
}

export class PortalSessionRequiredError extends AppError {
  constructor() {
    super(401, 'PORTAL_SESSION_REQUIRED', 'Open a portal link to continue');
  }
}

// ─── Appointments ──────────────────────────────────────

export class AppointmentDateOutOfRangeError extends AppError {
  constructor(earliestDate: string, latestDate: string) {
    super(
      400,
      'APPOINTMENT_DATE_OUT_OF_RANGE',
      `Pick a day between ${earliestDate} and ${latestDate}`,
      { earliestDate, latestDate }
    );
  }
}

export class AppointmentLimitReachedError extends AppError {
  constructor(limit: number) {
    super(
      409,
      'APPOINTMENT_LIMIT_REACHED',
      `A customer can have up to ${String(limit)} open appointment requests`
    );
  }
}

export class AppointmentClosedError extends AppError {
  constructor() {
    super(409, 'APPOINTMENT_CLOSED', 'The appointment was already declined, cancelled or held');
  }
}

export class AppointmentTimePassedError extends AppError {
  constructor() {
    super(400, 'APPOINTMENT_TIME_PASSED', 'Pick a time that has not passed yet');
  }
}

// ─── Staff and accounts ────────────────────────────────

export class StaffMemberExistsError extends AppError {
  constructor() {
    super(409, 'STAFF_MEMBER_EXISTS', 'That person is already on the team');
  }
}

export class CannotManageSelfError extends AppError {
  constructor() {
    super(
      409,
      'CANNOT_MANAGE_SELF',
      'Owners cannot change their own role, remove themselves or reset their own password here'
    );
  }
}

export class LastOwnerError extends AppError {
  constructor() {
    super(409, 'LAST_OWNER', 'A shop must keep at least one owner');
  }
}

export class SharedAccountError extends AppError {
  constructor() {
    super(
      409,
      'SHARED_ACCOUNT',
      'The account also belongs to another shop; only its holder can change the password'
    );
  }
}

export class EmailTakenError extends AppError {
  constructor() {
    super(409, 'EMAIL_TAKEN', 'Another account already uses that email');
  }
}

// 400, not 401: a wrong current password must not look like an expired session to the web,
// whose interceptor signs the person out on 401.
export class CurrentPasswordIncorrectError extends AppError {
  constructor() {
    super(400, 'CURRENT_PASSWORD_INCORRECT', 'The current password is not correct');
  }
}

// ─── Repairs ───────────────────────────────────────────

export class RepairJobClosedError extends AppError {
  constructor() {
    super(409, 'REPAIR_JOB_CLOSED', 'The repair was cancelled; reopen it first');
  }
}

export class RepairJobHasOrdersError extends AppError {
  constructor() {
    super(409, 'REPAIR_JOB_HAS_ORDERS', 'Stages of this repair have orders; unlink them first');
  }
}

export class RepairStageHasOrderError extends AppError {
  constructor() {
    super(409, 'REPAIR_STAGE_HAS_ORDER', 'The stage already has an order');
  }
}

export class RepairOrderAlreadyLinkedError extends AppError {
  constructor() {
    super(409, 'REPAIR_ORDER_ALREADY_LINKED', 'The order already belongs to a repair stage');
  }
}

export class RepairOrderOtherVehicleError extends AppError {
  constructor() {
    super(409, 'REPAIR_ORDER_OTHER_VEHICLE', 'The order is for another vehicle');
  }
}

export class LastRepairStageError extends AppError {
  constructor() {
    super(409, 'LAST_REPAIR_STAGE', 'A repair keeps at least one stage');
  }
}

export class RepairTemplateNameTakenError extends AppError {
  constructor(name: string) {
    super(409, 'REPAIR_TEMPLATE_NAME_TAKEN', `Another repair template is already called ${name}`);
  }
}

export class RepairStageLimitReachedError extends AppError {
  constructor(limit: number) {
    super(409, 'REPAIR_STAGE_LIMIT_REACHED', `A repair can have up to ${String(limit)} stages`, {
      limit,
    });
  }
}
