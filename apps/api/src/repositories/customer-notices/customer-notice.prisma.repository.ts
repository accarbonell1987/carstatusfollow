import {
  isNoticeStatus,
  type CustomerNotice,
  type CustomerNoticeSettings,
  type NewCustomerNotice,
} from '../../domain/customer-notice.js';
import type { PrismaClient } from '../../generated/prisma/client.js';

import type { CustomerNoticeRepository } from './customer-notice.repository.js';

const settingsSelect = { customerNoticesByDefault: true, customerNoticeStatuses: true } as const;
const noticeInclude = { sentBy: { select: { id: true, name: true } } } as const;

export class CustomerNoticePrismaRepository implements CustomerNoticeRepository {
  constructor(private readonly database: PrismaClient) {}

  async getSettings(shopId: string): Promise<CustomerNoticeSettings | null> {
    const row = await this.database.shop.findUnique({
      where: { id: shopId },
      select: settingsSelect,
    });
    return row
      ? {
          isOnByDefault: row.customerNoticesByDefault,
          statuses: row.customerNoticeStatuses.filter(isNoticeStatus),
        }
      : null;
  }

  async updateSettings(
    shopId: string,
    settings: CustomerNoticeSettings
  ): Promise<CustomerNoticeSettings | null> {
    const { count } = await this.database.shop.updateMany({
      where: { id: shopId },
      data: {
        customerNoticesByDefault: settings.isOnByDefault,
        customerNoticeStatuses: settings.statuses,
      },
    });
    return count === 0 ? null : this.getSettings(shopId);
  }

  async record(shopId: string, notice: NewCustomerNotice): Promise<CustomerNotice> {
    const row = await this.database.serviceOrderNotice.create({
      data: { ...notice, shopId },
      include: noticeInclude,
    });
    return toNotice(row);
  }

  async listForOrder(shopId: string, serviceOrderId: string): Promise<CustomerNotice[]> {
    const rows = await this.database.serviceOrderNotice.findMany({
      where: { shopId, serviceOrderId },
      include: noticeInclude,
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(toNotice);
  }
}

function toNotice(row: {
  id: string;
  status: CustomerNotice['status'] | 'delivered' | 'cancelled';
  trigger: CustomerNotice['trigger'];
  recipient: string;
  sentBy: { id: string; name: string } | null;
  createdAt: Date;
}): CustomerNotice {
  // Only notice statuses are ever written; the column shares the order status enum.
  const status = isNoticeStatus(row.status) ? row.status : 'received';
  return {
    id: row.id,
    status,
    trigger: row.trigger,
    recipient: row.recipient,
    sentBy: row.sentBy,
    createdAt: row.createdAt,
  };
}
