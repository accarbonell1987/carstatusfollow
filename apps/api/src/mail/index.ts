export type { MailMessage, Mailer } from './mailer.js';
export { ConsoleMailer } from './console-mailer.js';
export { InMemoryMailer } from './in-memory-mailer.js';
export { SmtpMailer, type SmtpMailerOptions } from './smtp-mailer.js';
export { feedbackMessage } from './feedback-message.js';
export { vehicleRegisteredMessage, type RegisteredVehicle } from './staff-messages.js';
export {
  appointmentAnsweredMessage,
  orderStatusMessage,
  portalLinkMessage,
  repairStageMessage,
  type AnsweredAppointment,
  type CustomerMessageContext,
} from './messages.js';
