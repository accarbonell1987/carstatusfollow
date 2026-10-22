import { z } from '@hono/zod-openapi';

import {
  NOTICE_STATUSES,
  type CustomerNotice,
  type CustomerNoticeSettings,
  type NoticeStatus,
} from '../../domain/customer-notice.js';

const NoticeStatusSchema = z.enum(NOTICE_STATUSES as [NoticeStatus, ...NoticeStatus[]]);

export const CustomerNoticeSettingsSchema = z
  .object({
    isOnByDefault: z.boolean().openapi({ description: "Where a new order's switch starts" }),
    statuses: z
      .array(NoticeStatusSchema)
      .max(NOTICE_STATUSES.length)
      .openapi({ description: 'Status changes that email the customer on their own' }),
  })
  .openapi('CustomerNoticeSettings');

export const CustomerNoticeSettingsResponseSchema = z
  .object({ success: z.literal(true), data: CustomerNoticeSettingsSchema })
  .openapi('CustomerNoticeSettingsResponse');

const CustomerNoticeSchema = z
  .object({
    id: z.string(),
    status: NoticeStatusSchema,
    trigger: z.enum(['auto', 'manual']),
    recipient: z.string(),
    sentBy: z.object({ id: z.string(), name: z.string() }).nullable(),
    createdAt: z.string().datetime(),
  })
  .openapi('CustomerNotice');

export const CustomerNoticeResponseSchema = z
  .object({ success: z.literal(true), data: CustomerNoticeSchema })
  .openapi('CustomerNoticeResponse');

export const CustomerNoticeListResponseSchema = z
  .object({ success: z.literal(true), data: z.array(CustomerNoticeSchema) })
  .openapi('CustomerNoticeListResponse');

export function toCustomerNoticeSettingsDto(
  settings: CustomerNoticeSettings
): z.infer<typeof CustomerNoticeSettingsSchema> {
  return { isOnByDefault: settings.isOnByDefault, statuses: settings.statuses };
}

export function toCustomerNoticeDto(notice: CustomerNotice): z.infer<typeof CustomerNoticeSchema> {
  return { ...notice, createdAt: notice.createdAt.toISOString() };
}
