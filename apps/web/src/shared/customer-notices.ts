import type { NoticeStatus, ServiceOrderStatus } from '@/types/entities';

/**
 * The statuses an email can tell the customer about, in flow order. Delivered and cancelled are
 * said at the counter. Mirrors the API's `NOTICE_STATUSES`.
 */
export const noticeStatuses: readonly NoticeStatus[] = [
  'received',
  'in_progress',
  'waiting_parts',
  'finished',
];

/** What the shop settings call each notice: the status the customer hears about. */
export const noticeStatusLabels: Record<NoticeStatus, string> = {
  received: 'Recibida',
  in_progress: 'En trabajo',
  waiting_parts: 'Esperando repuestos',
  finished: 'Terminada',
};

export function isNoticeStatus(status: ServiceOrderStatus): status is NoticeStatus {
  return (noticeStatuses as readonly ServiceOrderStatus[]).includes(status);
}
