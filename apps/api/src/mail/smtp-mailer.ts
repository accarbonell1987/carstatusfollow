import { createTransport, type Transporter } from 'nodemailer';

import type { MailMessage, Mailer } from './mailer.js';

export interface SmtpMailerOptions {
  /** smtp://user:pass@host:port, or smtps:// for TLS from the start. */
  url: string;
  from: string;
}

// A status change waits for its email, so a dead SMTP server must fail fast.
const TIMEOUT_MS = 10_000;

/** Any SMTP server: MailDev in development, a transactional provider in production. */
export class SmtpMailer implements Mailer {
  private readonly transport: Transporter;

  constructor(private readonly options: SmtpMailerOptions) {
    this.transport = createTransport(options.url, {
      connectionTimeout: TIMEOUT_MS,
      greetingTimeout: TIMEOUT_MS,
      socketTimeout: TIMEOUT_MS,
    });
  }

  async send({ to, subject, text, html }: MailMessage): Promise<void> {
    await this.transport.sendMail({ from: this.options.from, to, subject, text, html });
  }
}
