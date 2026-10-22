import type {
  CustomerNotice,
  CustomerNoticeSettings,
  NewCustomerNotice,
} from '../../domain/customer-notice.js';

/** The shop's notice settings, which live on the shop row, and the notices orders sent. */
export interface CustomerNoticeRepository {
  getSettings(shopId: string): Promise<CustomerNoticeSettings | null>;
  updateSettings(
    shopId: string,
    settings: CustomerNoticeSettings
  ): Promise<CustomerNoticeSettings | null>;
  record(shopId: string, notice: NewCustomerNotice): Promise<CustomerNotice>;
  /** Newest first. */
  listForOrder(shopId: string, serviceOrderId: string): Promise<CustomerNotice[]>;
}
