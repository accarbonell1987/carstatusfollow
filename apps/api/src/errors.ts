import type { PlanModule } from './domain/plan.js';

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

// The tenant signed in fine but holds no active CarStatus plan, trial or grant.
export class EntitlementRequiredError extends AppError {
  constructor() {
    super(403, 'ENTITLEMENT_REQUIRED', 'Your organization has no active CarStatus plan');
  }
}

// The plan has CarStatus but not this part of it (portal, maintenance or repairs).
export class ModuleNotInPlanError extends AppError {
  constructor(module: PlanModule) {
    super(
      403,
      'MODULE_NOT_IN_PLAN',
      `The organization's CarStatus plan does not include ${module}`,
      {
        module,
      }
    );
  }
}

// The plan caps how many people use CarStatus and this one would go past it. Whoever already
// works there keeps working; the owner moves up a plan or frees a seat in Corehub.
export class PlanUserLimitError extends AppError {
  constructor(limit: number) {
    super(403, 'PLAN_USER_LIMIT', `The CarStatus plan allows ${String(limit)} people`, { limit });
  }
}

// The plan caps the orders a shop opens each month and this one would go past it. The count
// starts over on the first of the month; until then the owner can move up a plan.
export class PlanOrderLimitError extends AppError {
  constructor(limit: number, resetsOn: string) {
    super(403, 'PLAN_ORDER_LIMIT', `The CarStatus plan allows ${String(limit)} orders a month`, {
      limit,
      resetsOn,
    });
  }
}

export class PlanAiCreditsLimitError extends AppError {
  constructor(limit: number, used: number, resetsOn: string) {
    super(
      403,
      'PLAN_AI_CREDITS_LIMIT',
      `The month's ${String(limit)} AI credits are spent (${String(used)} used)`,
      { limit, used, resetsOn }
    );
  }
}

// ─── Team (the organization's people, kept in the IAM) ──

// The IAM only lets the organization's admin see and change product roles.
export class TeamAdminOnlyError extends AppError {
  constructor() {
    super(403, 'TEAM_ADMIN_ONLY', "Only the organization's admin manages the team");
  }
}

// The IAM names a user CarStatus has never seen: they have not opened CarStatus yet.
export class UserNotFoundError extends AppError {
  constructor(iamUserId: string) {
    super(404, 'USER_NOT_FOUND', `No CarStatus user for IAM user '${iamUserId}'`);
  }
}

export class TeamMemberNotFoundError extends AppError {
  constructor() {
    super(404, 'TEAM_MEMBER_NOT_FOUND', 'No such member in this organization');
  }
}

// Organization admins are owners in CarStatus whatever product role they hold.
export class TeamAdminRoleFixedError extends AppError {
  constructor() {
    super(409, 'TEAM_ADMIN_ROLE_FIXED', "An organization admin is always CarStatus's owner");
  }
}

// The IAM has no such CarStatus role yet: CarStatus registers them on boot.
export class TeamRoleMissingError extends AppError {
  constructor(role: string) {
    super(409, 'TEAM_ROLE_MISSING', `The IAM has no CarStatus role ${role} yet`);
  }
}

export class TeamUnavailableError extends AppError {
  constructor() {
    super(502, 'TEAM_UNAVAILABLE', 'The IAM did not answer about the team');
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

export class InvalidPricePercentError extends AppError {
  constructor() {
    super(
      400,
      'INVALID_PRICE_PERCENT',
      'The percentage must be above -100, up to 1000, not 0 and with at most two decimals'
    );
  }
}

// One price past the limit stops the whole change: it applies to every part or to none.
export class PartPriceTooHighError extends AppError {
  constructor() {
    super(400, 'PART_PRICE_TOO_HIGH', 'The percentage takes at least one price past the limit');
  }
}

// Prices moved since the preview: someone edited one, or another change was applied.
export class PricePreviewOutdatedError extends AppError {
  constructor() {
    super(409, 'PRICE_PREVIEW_OUTDATED', 'Prices changed since the preview; nothing was written');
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

export class MaintenanceNoRuleError extends AppError {
  constructor() {
    super(
      409,
      'MAINTENANCE_NO_RULE',
      'No maintenance rule applies to this service on this vehicle'
    );
  }
}

export class MaintenanceLastDoneInFutureError extends AppError {
  constructor() {
    super(400, 'MAINTENANCE_LAST_DONE_IN_FUTURE', 'The last service cannot be after today');
  }
}

export class MaintenanceOdometerRequiredError extends AppError {
  constructor() {
    super(
      400,
      'MAINTENANCE_ODOMETER_REQUIRED',
      'This service comes back by distance only, so the reading at the last service is needed'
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

export class AppointmentNotUpcomingError extends AppError {
  constructor() {
    super(
      409,
      'APPOINTMENT_NOT_UPCOMING',
      'Only a confirmed visit still ahead has a calendar file'
    );
  }
}

export class AppointmentTimePassedError extends AppError {
  constructor() {
    super(400, 'APPOINTMENT_TIME_PASSED', 'Pick a time that has not passed yet');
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

// ─── Shop reset ────────────────────────────────────────

// The name typed to confirm a reset is not the shop's: the backoffice asked about another one.
export class ShopResetNameMismatchError extends AppError {
  constructor() {
    super(409, 'SHOP_RESET_NAME_MISMATCH', 'The confirmation does not match the shop name');
  }
}

// ─── Customer notices ──────────────────────────────────

// "Enviar aviso ahora" needs somewhere to send it.
export class CustomerEmailMissingError extends AppError {
  constructor() {
    super(409, 'CUSTOMER_EMAIL_MISSING', 'The customer has no email to send the notice to');
  }
}

// The customer said they do not want notices; the shop changes that on the customer first.
export class CustomerNoticesDeclinedError extends AppError {
  constructor() {
    super(409, 'CUSTOMER_NOTICES_DECLINED', 'The customer does not want notices');
  }
}

// Delivered and cancelled orders are told at the counter; there is no email for them.
export class NoticeNotAvailableError extends AppError {
  constructor(status: string) {
    super(409, 'NOTICE_NOT_AVAILABLE', `There is no notice for an order that is ${status}`, {
      status,
    });
  }
}

// ─── Reception assistant ───────────────────────────────

// Each shop pays for its own Claude key; until the owner loads one, there is no assistant.
export class AiNotConfiguredError extends AppError {
  constructor() {
    super(409, 'AI_NOT_CONFIGURED', 'The shop has not loaded its Claude key yet');
  }
}

// Anthropic turned the shop's key down: wrong or revoked.
export class AiKeyRejectedError extends AppError {
  constructor() {
    super(422, 'AI_KEY_REJECTED', 'Claude rejected the shop key');
  }
}

// Anthropic took the key but the account behind it has no credit left.
export class AiKeyNoCreditError extends AppError {
  constructor() {
    super(422, 'AI_KEY_NO_CREDIT', 'The shop key has no Claude credit left');
  }
}

// Anthropic needs a workspace behind the key; the owner loads one that belongs to a workspace.
export class AiKeyNotInWorkspaceError extends AppError {
  constructor() {
    super(422, 'AI_KEY_NOT_IN_WORKSPACE', 'The shop key does not belong to an Anthropic workspace');
  }
}

// Claude turned down a request this server built; rewording the dictation does not help.
export class AiRequestInvalidError extends AppError {
  constructor() {
    super(502, 'AI_REQUEST_INVALID', 'Claude rejected the request the server sent');
  }
}

// Claude is busy, rate limited the key, or could not be reached; trying again later works.
export class AiUnavailableError extends AppError {
  constructor() {
    super(502, 'AI_UNAVAILABLE', 'Claude could not answer right now');
  }
}

// OpenAI or DeepSeek turned the shop's key down: wrong, revoked or without credit.
export class AiProviderKeyRejectedError extends AppError {
  constructor(provider: string) {
    super(422, 'AI_PROVIDER_KEY_REJECTED', `${provider} rejected the shop key`, { provider });
  }
}

// Claude answered, but not with a draft the shop can use.
export class AiDraftFailedError extends AppError {
  constructor(reason: string) {
    super(502, 'AI_DRAFT_FAILED', `The assistant could not prepare a draft: ${reason}`);
  }
}

// Claude answered a view's dictation, but not with something that view can use.
export class AiDictationFailedError extends AppError {
  constructor(reason: string) {
    super(502, 'AI_DICTATION_FAILED', `The assistant could not complete the dictation: ${reason}`);
  }
}

// A draft opens one order; a second order starts from a new reception.
export class IntakeDraftUsedError extends AppError {
  constructor() {
    super(409, 'INTAKE_DRAFT_USED', 'This draft already opened an order');
  }
}

// The shop dictates with the phone, or its provider has no key: voice notes cannot be read.
export class TranscriptionNotConfiguredError extends AppError {
  constructor() {
    super(409, 'TRANSCRIPTION_NOT_CONFIGURED', 'The shop has no transcription provider set up');
  }
}

// The transcription provider turned the shop's key down: wrong, revoked, or without credit.
export class TranscriptionKeyRejectedError extends AppError {
  constructor() {
    super(422, 'TRANSCRIPTION_KEY_REJECTED', 'The transcription provider rejected the shop key');
  }
}

// The provider is down, busy, or heard nothing; typing or dictating with the phone still works.
export class TranscriptionFailedError extends AppError {
  constructor(reason: string) {
    super(502, 'TRANSCRIPTION_FAILED', `The voice note could not be transcribed: ${reason}`);
  }
}

export class AudioTypeNotAllowedError extends AppError {
  constructor(contentType: string) {
    super(
      415,
      'AUDIO_TYPE_NOT_ALLOWED',
      `Voice notes must be audio the providers read, not ${contentType}`
    );
  }
}

// The shop reads summaries with the phone's voice, or its provider has no key.
export class SpeechNotConfiguredError extends AppError {
  constructor() {
    super(409, 'SPEECH_NOT_CONFIGURED', 'The shop has no voice provider set up');
  }
}

// The voice provider turned the shop's key down: wrong, revoked, or without credit.
export class SpeechKeyRejectedError extends AppError {
  constructor() {
    super(422, 'SPEECH_KEY_REJECTED', 'The voice provider rejected the shop key');
  }
}

// The voice provider is down or busy; the phone's own voice still reads the summary.
export class SpeechFailedError extends AppError {
  constructor(reason: string) {
    super(502, 'SPEECH_FAILED', `The summary could not be read aloud: ${reason}`);
  }
}

// Claude answered, but not with a summary.
export class AiSummaryFailedError extends AppError {
  constructor(reason: string) {
    super(502, 'AI_SUMMARY_FAILED', `The assistant could not summarize the history: ${reason}`);
  }
}

// Claude could not answer a question about the history.
export class AiAnswerFailedError extends AppError {
  constructor(reason: string) {
    super(502, 'AI_ANSWER_FAILED', `The assistant could not answer about the history: ${reason}`);
  }
}

// The vehicle has no visits yet: there is nothing to summarize.
export class NothingToSummarizeError extends AppError {
  constructor() {
    super(409, 'NOTHING_TO_SUMMARIZE', 'The vehicle has no history to summarize yet');
  }
}

// A delivered or cancelled order keeps its log as it was.
export class OrderLogClosedError extends AppError {
  constructor() {
    super(409, 'ORDER_LOG_CLOSED', 'The order is delivered or cancelled; its log is closed');
  }
}

// Someone else's note: only its author or an owner changes it.
export class LogNoteNotYoursError extends AppError {
  constructor() {
    super(403, 'LOG_NOTE_NOT_YOURS', 'Only the author or an owner can change this note');
  }
}
