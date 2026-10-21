import { z } from '@hono/zod-openapi';

import {
  FEEDBACK_KINDS,
  FEEDBACK_STATUSES,
  MAX_FEEDBACK_LENGTH,
  type Feedback,
  type FeedbackInput,
} from '../../domain/feedback.js';
import { PhotoFileSchema } from '../../lib/photo-schemas.js';
import type { FeedbackView } from '../../services/feedback.service.js';

/** The same form for staff and customers: multipart, so a screenshot can come along. */
export const SubmitFeedbackSchema = z.object({
  kind: z.enum(FEEDBACK_KINDS),
  message: z.string().trim().min(1).max(MAX_FEEDBACK_LENGTH),
  page: z.string().max(300).optional().openapi({ description: 'The path of the screen' }),
  file: PhotoFileSchema.optional().openapi({ description: 'An optional screenshot' }),
});

/** What the author gets back: enough to say "received", nothing about other comments. */
export const FeedbackReceiptSchema = z
  .object({
    id: z.string(),
    createdAt: z.string().datetime(),
  })
  .openapi('FeedbackReceipt');

export const FeedbackReceiptResponseSchema = z.object({
  success: z.literal(true),
  data: FeedbackReceiptSchema,
});

export function toFeedbackInput(
  form: z.infer<typeof SubmitFeedbackSchema>,
  userAgent: string | undefined
): FeedbackInput {
  return {
    kind: form.kind,
    message: form.message,
    page: form.page ?? null,
    userAgent: userAgent?.slice(0, 300) ?? null,
  };
}

export function toFeedbackReceiptDto(feedback: Feedback) {
  return { id: feedback.id, createdAt: feedback.createdAt.toISOString() };
}

export const FeedbackStatusSchema = z.enum(FEEDBACK_STATUSES);

/** A comment as Corehub's backoffice lists it. */
export function toFeedbackDto(feedback: FeedbackView) {
  return {
    id: feedback.id,
    shopId: feedback.shopId,
    shopName: feedback.shopName,
    author: feedback.author,
    kind: feedback.kind,
    message: feedback.message,
    page: feedback.page,
    userAgent: feedback.userAgent,
    appVersion: feedback.appVersion,
    photoUrl: feedback.photoUrl,
    status: feedback.status,
    createdAt: feedback.createdAt.toISOString(),
  };
}
