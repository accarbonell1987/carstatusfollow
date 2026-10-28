export { INVALID_PRICE_MESSAGE, REQUIRED_MESSAGE } from './form-validation';
export type { FieldErrors } from './form-validation';
export { useSubmitAttempt } from './use-submit-attempt';
export { appVersion } from './app-version';
export { formatMoney, getCurrencyDecimals, getCurrencySymbol, parseMoneyInput } from './money';
export { parseOdometer } from './odometer';
export { describeInterval, parseWholeNumber } from './maintenance';
export { illustrations } from './illustrations';
export { useMediaQuery } from './use-media-query';
export type { IllustrationName } from './illustrations';
export { getErrorMessage } from './error-messages';
export { routes } from './routes';
export { getInitials } from './initials';
export { preparePhoto, shrinkLogo, shrinkPhoto, type PreparedPhoto } from './image';
export { usageUnitLabels, usageUnitShortLabels, vehicleTypeLabels } from './vehicles';
export { hasWhatsAppNumber, toWhatsAppNumber, whatsAppLink } from './whatsapp';
export { saveFile } from './download';
export { copyText } from './clipboard';
export {
  feedbackKindLabels,
  feedbackKinds,
  MAX_FEEDBACK_LENGTH,
  type FeedbackFormData,
} from './feedback';
export { roleDescriptions, roleLabels, staffRoles } from './roles';
export {
  allowanceStateOf,
  planModuleLabels,
  planModuleRequiredPlans,
  type AllowanceState,
} from './plans';
export { isPasswordLongEnough, looksLikeEmail, MIN_PASSWORD_LENGTH } from './credentials';
export { getSectionText, splitEmphasis } from './help';
export type { HelpBlock, HelpLink, HelpSection } from './help';
export {
  appointmentStatusTones,
  dueStatusTones,
  orderStatusTones,
  repairStatusTones,
} from './status-tones';
export type { StatusTone } from './status-tones';
export {
  describeStarterCatalogPreview,
  describeStarterCatalogResult,
  hasStarterCatalogAdditions,
} from './starter-catalog';
export {
  daysInShop,
  describeRepairVehicle,
  describeStagePosition,
  formatCalendarDate,
  isStageActive,
  isStageLate,
  repairStatusLabels,
  stageStateLabels,
  todayCalendarDate,
  toShopTimelineStage,
  toStageLinks,
} from './repairs';
export type { RepairStageLink, TimelineStage } from './repairs';
export {
  EMPTY_PART_FORM,
  EMPTY_SERVICE_TYPE_FORM,
  isPartFormComplete,
  isServiceTypeFormComplete,
  toPartCreate,
  toPartFormData,
  toPartUpdate,
  toServiceTypeCreate,
  toServiceTypeFormData,
  toServiceTypeUpdate,
} from './catalog-forms';
export type { PartFormData, ServiceTypeFormData } from './catalog-forms';
export { isNoticeStatus, noticeStatuses, noticeStatusLabels } from './customer-notices';
export {
  damageSilhouetteOf,
  damageZoneLabels,
  damageZones,
  EMPTY_INTAKE_FORM,
  fuelGaugeAngle,
  fuelLevelLabels,
  getDamageNumber,
  MAX_DAMAGE_NOTE_LENGTH,
  setDamageNote,
  silhouetteZones,
  toggleDamageZone,
  fuelLevels,
  isIntakeFormEmpty,
  isSameIntake,
  toIntakeFormData,
  toIntakeInput,
  warningLightLabels,
  warningLights,
  warningLightSeverity,
  type IntakeFormData,
} from './intake';
export type { DamageSilhouette } from './intake';
export {
  assignPhotoZone,
  describeZoneCounts,
  getZoneChoices,
  toggleSelectedPhoto,
} from './photo-zones';
export { dueStatusLabels, orderStatusLabels } from './status-labels';
export {
  appendDictation,
  describeInferredFields,
  describeVehicleHint,
  inferredFieldLabels,
  MAX_INTAKE_PHOTOS,
  MAX_INTAKE_TEXT_LENGTH,
  LIVE_DICTATION_PREVIEW_MS,
  MAX_VOICE_NOTE_SECONDS,
  shouldCloseLiveSegment,
  OPENAI_VOICES,
  SPEECH_SAMPLE,
  speechProviderOptions,
  transcriptionProviderOptions,
} from './assistant';
export type {
  DictationControls,
  DictationProfileId,
  RecorderState,
  VoiceRecorderControls,
} from './assistant';
export { createAutosaver, describeAutosaveStatus } from './autosave';
export type { Autosaver, AutosaveStatus } from './autosave';
export { applyNomenclators, DEFAULT_NOMENCLATOR_TEXTS } from './nomenclators';
export type { NomenclatorCodes, NomenclatorGroupCode, NomenclatorTexts } from './nomenclators';
