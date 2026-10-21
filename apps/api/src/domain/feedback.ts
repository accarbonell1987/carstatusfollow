/**
 * Comments about CarStatus itself, from anyone who uses it: staff from the header, customers
 * from the portal. They are for whoever builds the product, so they go by email to
 * FEEDBACK_EMAIL and to Corehub's backoffice, never to the shop.
 */
import { photoExtensions } from './photo.js';
import type { UsageActor } from './usage.js';

export const FEEDBACK_KINDS = ['problem', 'idea', 'praise'] as const;
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number];

/** Where each comment stands for whoever answers them: new, read, dealt with. */
export const FEEDBACK_STATUSES = ['new', 'seen', 'resolved'] as const;
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number];

/** Long enough for a detailed report from a phone; a novel goes in several. */
export const MAX_FEEDBACK_LENGTH = 2000;

/** Who wrote it, copied at the time: the row outlives a reset that deletes the customer. */
export interface FeedbackAuthor {
  kind: UsageActor;
  id: string;
  name: string;
  email: string | null;
  /** The staff role; null for customers. */
  role: string | null;
}

/** What the form sends, plus what the browser knows without asking. */
export interface FeedbackInput {
  kind: FeedbackKind;
  message: string;
  page: string | null;
  userAgent: string | null;
}

export interface NewFeedback extends FeedbackInput {
  id: string;
  shopId: string;
  author: FeedbackAuthor;
  appVersion: string | null;
  photoKey: string | null;
}

export interface Feedback extends NewFeedback {
  shopName: string;
  status: FeedbackStatus;
  createdAt: Date;
}

/** Next to the shop's other files, so a shop's bucket folder holds everything it sent. */
export function feedbackPhotoKey(shopId: string, feedbackId: string, contentType: string): string {
  const extension = photoExtensions[contentType] ?? 'bin';
  return `shops/${shopId}/feedback/${feedbackId}.${extension}`;
}
