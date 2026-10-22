import type { ServiceOrderStatus } from './service-order.js';

/**
 * The statuses an email can tell the customer about. Delivered and cancelled are said at the
 * counter, so there is nothing to email.
 */
export type NoticeStatus = Extract<
  ServiceOrderStatus,
  'received' | 'in_progress' | 'waiting_parts' | 'finished'
>;

export const NOTICE_STATUSES: readonly NoticeStatus[] = [
  'received',
  'in_progress',
  'waiting_parts',
  'finished',
];

export function isNoticeStatus(status: ServiceOrderStatus): status is NoticeStatus {
  return (NOTICE_STATUSES as readonly ServiceOrderStatus[]).includes(status);
}

/**
 * How the shop tells customers about their orders. `isOnByDefault` is where each new order's
 * "avisar al cliente" starts; `statuses` are the changes that send an email on their own.
 */
export interface CustomerNoticeSettings {
  isOnByDefault: boolean;
  statuses: NoticeStatus[];
}

/** Automatic on a status change, or manual when someone pressed "Enviar aviso ahora". */
export type NoticeTrigger = 'auto' | 'manual';

/** An email that went out about an order. */
export interface CustomerNotice {
  id: string;
  status: NoticeStatus;
  trigger: NoticeTrigger;
  recipient: string;
  sentBy: { id: string; name: string } | null;
  createdAt: Date;
}

export interface NewCustomerNotice {
  serviceOrderId: string;
  status: NoticeStatus;
  trigger: NoticeTrigger;
  recipient: string;
  sentById: string | null;
}
