export interface MailMessage {
  to: string;
  subject: string;
  /** Plain text for clients that do not render HTML; also what tests read. */
  text: string;
  html: string;
  /**
   * Shown as the sender's name. Every shop sends through the platform's mailbox, so the
   * address stays the platform's; the name says which shop the email is from.
   */
  senderName?: string | undefined;
  /** Where the customer's reply goes: the shop's own contact email. */
  replyTo?: string | undefined;
}

/** How the API sends email. Sending can fail; callers decide whether that matters. */
export interface Mailer {
  send(message: MailMessage): Promise<void>;
}
