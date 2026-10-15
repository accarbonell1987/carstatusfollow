export type { MailMessage, Mailer } from './mailer.js';
export { ConsoleMailer } from './console-mailer.js';
export { InMemoryMailer } from './in-memory-mailer.js';
export { SmtpMailer, type SmtpMailerOptions } from './smtp-mailer.js';
export {
  isNotifiedStatus,
  orderStatusMessage,
  portalLinkMessage,
  type CustomerMessageContext,
} from './messages.js';
