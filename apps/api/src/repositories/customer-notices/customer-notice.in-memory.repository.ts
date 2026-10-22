import type {
  CustomerNotice,
  CustomerNoticeSettings,
  NewCustomerNotice,
} from '../../domain/customer-notice.js';

import type { CustomerNoticeRepository } from './customer-notice.repository.js';

/** In-memory implementation for tests: every shop starts with the schema defaults. */
export class CustomerNoticeInMemoryRepository implements CustomerNoticeRepository {
  private readonly settings = new Map<string, CustomerNoticeSettings>();
  readonly notices: (CustomerNotice & { shopId: string; serviceOrderId: string })[] = [];
  /** Who sent a manual notice, by user id; tests fill it as the auth repository would. */
  readonly userNames = new Map<string, string>();
  private nextId = 1;

  getSettings(shopId: string): Promise<CustomerNoticeSettings | null> {
    return Promise.resolve(this.settingsOf(shopId));
  }

  updateSettings(
    shopId: string,
    settings: CustomerNoticeSettings
  ): Promise<CustomerNoticeSettings | null> {
    this.settings.set(shopId, settings);
    return Promise.resolve(settings);
  }

  record(shopId: string, notice: NewCustomerNotice): Promise<CustomerNotice> {
    const { sentById, serviceOrderId, ...rest } = notice;
    const stored = {
      ...rest,
      id: `notice-${String(this.nextId++)}`,
      shopId,
      serviceOrderId,
      sentBy: sentById ? { id: sentById, name: this.userNames.get(sentById) ?? sentById } : null,
      createdAt: new Date(),
    };
    this.notices.push(stored);
    return Promise.resolve(toNotice(stored));
  }

  listForOrder(shopId: string, serviceOrderId: string): Promise<CustomerNotice[]> {
    return Promise.resolve(
      this.notices
        .filter((notice) => notice.shopId === shopId && notice.serviceOrderId === serviceOrderId)
        .reverse()
        .map(toNotice)
    );
  }

  private settingsOf(shopId: string): CustomerNoticeSettings {
    return (
      this.settings.get(shopId) ?? {
        isOnByDefault: true,
        statuses: ['in_progress', 'waiting_parts', 'finished'],
      }
    );
  }
}

function toNotice({
  id,
  status,
  trigger,
  recipient,
  sentBy,
  createdAt,
}: CustomerNotice): CustomerNotice {
  return { id, status, trigger, recipient, sentBy, createdAt };
}
