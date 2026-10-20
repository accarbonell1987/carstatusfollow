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

  async send({ to, subject, text, html, senderName, replyTo }: MailMessage): Promise<void> {
    await this.transport.sendMail({
      from: toSender(this.options.from, senderName),
      to,
      subject,
      text,
      html,
      ...(replyTo ? { replyTo } : {}),
    });
  }
}

/**
 * The platform's address (MAIL_FROM, "Name <address>" or a bare address) under the shop's
 * name. Sending from the platform's own domain keeps SPF/DKIM valid; the name and the
 * Reply-To are what make the email the shop's.
 */
export function toSender(
  configuredFrom: string,
  senderName: string | undefined
): string | { name: string; address: string } {
  if (!senderName) {
    return configuredFrom;
  }
  const address = /<([^>]+)>/.exec(configuredFrom)?.[1] ?? configuredFrom.trim();
  return { name: senderName, address };
}
