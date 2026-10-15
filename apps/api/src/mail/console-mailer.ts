import type { MailMessage, Mailer } from './mailer.js';

/**
 * Stands in when no SMTP server is configured: the email goes to the log instead, so portal
 * links can still be followed in development.
 */
export class ConsoleMailer implements Mailer {
  send({ to, subject, text }: MailMessage): Promise<void> {
    console.info(
      `Email not sent (MAIL_SMTP_URL is not set)\nTo: ${to}\nSubject: ${subject}\n\n${text}`
    );
    return Promise.resolve();
  }
}
