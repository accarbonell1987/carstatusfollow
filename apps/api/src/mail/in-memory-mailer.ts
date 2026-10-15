import type { MailMessage, Mailer } from './mailer.js';

/** Keeps what was sent; tests read `sent`, or set `failure` to make sending throw. */
export class InMemoryMailer implements Mailer {
  readonly sent: MailMessage[] = [];
  failure: Error | null = null;

  send(message: MailMessage): Promise<void> {
    if (this.failure) {
      return Promise.reject(this.failure);
    }
    this.sent.push(message);
    return Promise.resolve();
  }
}
