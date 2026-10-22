import type { Appointment } from '../domain/appointment.js';
import {
  isNoticeStatus,
  NOTICE_STATUSES,
  type CustomerNotice,
  type CustomerNoticeSettings,
  type NoticeStatus,
  type NoticeTrigger,
} from '../domain/customer-notice.js';
import type { Customer } from '../domain/customer.js';
import { describeRepairJob, type RepairJob } from '../domain/repair-job.js';
import type { ServiceOrder } from '../domain/service-order.js';
import {
  CustomerEmailMissingError,
  CustomerNoticesDeclinedError,
  NoticeNotAvailableError,
  NotFoundError,
} from '../errors.js';
import {
  appointmentAnsweredMessage,
  orderStatusMessage,
  repairStageMessage,
  type Mailer,
} from '../mail/index.js';
import type { CustomerNoticeRepository } from '../repositories/customer-notices/index.js';
import type { CustomerRepository } from '../repositories/customers/index.js';
import type { RepairJobRepository } from '../repositories/repair-jobs/index.js';
import type { ShopRepository } from '../repositories/shops/index.js';

import type { PortalAccessService } from './portal-access.service.js';

interface CustomerNotificationDependencies {
  customers: Pick<CustomerRepository, 'findById'>;
  shops: Pick<ShopRepository, 'findProfile'>;
  repairJobs: Pick<RepairJobRepository, 'list'>;
  portal: Pick<PortalAccessService, 'shareLink'>;
  notices: CustomerNoticeRepository;
  mailer: Mailer;
  /** Customer emails come with the portal: they link to it. Omitted: always. */
  isPortalEnabled?: ((shopId: string) => Promise<boolean>) | undefined;
}

type Reachable = Pick<Customer, 'id' | 'name'> & { email: string };

/** Tells customers by email how their vehicle is doing, with a link to the portal. */
export class CustomerNotificationService {
  constructor(private readonly dependencies: CustomerNotificationDependencies) {}

  async settings(shopId: string): Promise<CustomerNoticeSettings> {
    const settings = await this.dependencies.notices.getSettings(shopId);
    if (!settings) {
      throw new NotFoundError('Shop', shopId);
    }
    return settings;
  }

  /** Statuses are kept once each and in the order an order goes through them. */
  async updateSettings(
    shopId: string,
    settings: CustomerNoticeSettings
  ): Promise<CustomerNoticeSettings> {
    const statuses = NOTICE_STATUSES.filter((status) => settings.statuses.includes(status));
    const updated = await this.dependencies.notices.updateSettings(shopId, {
      isOnByDefault: settings.isOnByDefault,
      statuses,
    });
    if (!updated) {
      throw new NotFoundError('Shop', shopId);
    }
    return updated;
  }

  listForOrder(shopId: string, orderId: string): Promise<CustomerNotice[]> {
    return this.dependencies.notices.listForOrder(shopId, orderId);
  }

  /**
   * On its own, an order emails only when its "avisar al cliente" is on, the shop chose this
   * status, and the customer has an email and accepted notices. A new order counts as a change
   * to "received".
   */
  async orderStatusChanged(shopId: string, order: ServiceOrder): Promise<void> {
    const { status } = order;
    if (!order.notifyCustomer || !isNoticeStatus(status)) {
      return;
    }
    if (!(await this.isPortalEnabled(shopId))) {
      return;
    }
    const settings = await this.settings(shopId);
    if (!settings.statuses.includes(status)) {
      return;
    }
    const customer = await this.dependencies.customers.findById(shopId, order.customer.id);
    if (!customer?.email || !customer.notifyOptIn) {
      return;
    }
    await this.sendOrderNotice(
      shopId,
      order,
      status,
      { ...customer, email: customer.email },
      {
        trigger: 'auto',
        sentById: null,
      }
    );
  }

  /**
   * "Enviar aviso ahora": the customer asked, so it goes whatever the shop's settings and the
   * order's switch say. It still needs an email and a customer who accepted notices.
   */
  async sendOrderNoticeNow(
    shopId: string,
    order: ServiceOrder,
    sentById: string
  ): Promise<CustomerNotice> {
    const { status } = order;
    if (!isNoticeStatus(status)) {
      throw new NoticeNotAvailableError(status);
    }
    const customer = await this.dependencies.customers.findById(shopId, order.customer.id);
    if (!customer) {
      throw new NotFoundError('Customer', order.customer.id);
    }
    if (!customer.email) {
      throw new CustomerEmailMissingError();
    }
    if (!customer.notifyOptIn) {
      throw new CustomerNoticesDeclinedError();
    }
    return this.sendOrderNotice(
      shopId,
      order,
      status,
      { ...customer, email: customer.email },
      {
        trigger: 'manual',
        sentById,
      }
    );
  }

  private async sendOrderNotice(
    shopId: string,
    order: ServiceOrder,
    status: NoticeStatus,
    customer: Reachable,
    { trigger, sentById }: { trigger: NoticeTrigger; sentById: string | null }
  ): Promise<CustomerNotice> {
    const { shops, portal, mailer, notices } = this.dependencies;
    const [shop, repair] = await Promise.all([
      shops.findProfile(shopId),
      this.repairOf(shopId, order.id),
    ]);
    if (!shop) {
      throw new NotFoundError('Shop', shopId);
    }
    const link = await portal.shareLink(shopId, customer.id, 'email');
    const context = { shop, customerName: customer.name, portalUrl: link.url };
    const stage = repair?.stages.find((candidate) => candidate.order?.id === order.id);
    // A repair's stage starts when it is worked on: receiving its car is a plain order notice.
    await mailer.send(
      repair && stage && status !== 'received'
        ? repairStageMessage(
            context,
            { to: customer.email },
            repair,
            stage.id,
            status,
            shop.currency
          )
        : orderStatusMessage(context, { to: customer.email }, { ...order, status }, shop.currency)
    );
    return notices.record(shopId, {
      serviceOrderId: order.id,
      status,
      trigger,
      recipient: customer.email,
      sentById,
    });
  }

  private async isPortalEnabled(shopId: string): Promise<boolean> {
    return (await this.dependencies.isPortalEnabled?.(shopId)) ?? true;
  }

  /** The repair this order is a stage of, unless it was cancelled: then it is a plain order. */
  private async repairOf(shopId: string, orderId: string): Promise<RepairJob | null> {
    const page = await this.dependencies.repairJobs.list(shopId, {
      serviceOrderId: orderId,
      page: 1,
      pageSize: 1,
    });
    const record = page.data[0];
    if (!record) {
      return null;
    }
    const repair = describeRepairJob(record);
    return repair.status === 'cancelled' ? null : repair;
  }

  /**
   * The customer asked for the visit, so they hear the answer whenever they gave an email,
   * whatever their choice about status notices.
   */
  async appointmentAnswered(shopId: string, appointment: Appointment): Promise<void> {
    const { status, customer } = appointment;
    if ((status !== 'confirmed' && status !== 'declined') || !customer.email) {
      return;
    }
    if (!(await this.isPortalEnabled(shopId))) {
      return;
    }
    const { shops, portal, mailer } = this.dependencies;
    const shop = await shops.findProfile(shopId);
    if (!shop) {
      return;
    }
    const link = await portal.shareLink(shopId, customer.id, 'email');
    await mailer.send(
      appointmentAnsweredMessage(
        { shop, customerName: customer.name, portalUrl: link.url },
        { to: customer.email },
        { ...appointment, status },
        shop.timezone
      )
    );
  }
}
