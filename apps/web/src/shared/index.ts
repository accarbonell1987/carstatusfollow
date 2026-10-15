export { appVersion } from './app-version';
export { formatMoney, parseMoneyInput } from './money';
export { getErrorMessage } from './error-messages';
export { routes } from './routes';
export { shrinkPhoto } from './image';
export { usageUnitLabels, usageUnitShortLabels, vehicleTypeLabels } from './vehicles';
export { toWhatsAppNumber, whatsAppLink } from './whatsapp';
export { saveFile } from './download';
export { copyText } from './clipboard';
export { roleDescriptions, roleLabels, staffRoles } from './roles';
export { isPasswordLongEnough, looksLikeEmail, MIN_PASSWORD_LENGTH } from './credentials';
export { getSectionText, splitEmphasis } from './help';
export type { HelpBlock, HelpLink, HelpSection } from './help';
export { appointmentStatusTones, dueStatusTones, orderStatusTones } from './status-tones';
export type { StatusTone } from './status-tones';
export {
  describeStarterCatalogPreview,
  describeStarterCatalogResult,
  hasStarterCatalogAdditions,
} from './starter-catalog';
