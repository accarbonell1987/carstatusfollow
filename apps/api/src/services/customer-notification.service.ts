import type { Appointment } from '../domain/appointment.js';
import { describeRepairJob, type RepairJob } from '../domain/repair-job.js';
import type { ServiceOrder } from '../domain/service-order.js';
import {
  appointmentAnsweredMessage,
  isNotifiedStatus,
  orderStatusMessage,
  repairStageMessage,
  type Mailer,
} from '../mail/index.js';
import type { CustomerRepository } from '../repositories/customers/index.js';
import type { RepairJobRepository } from '../repositories/repair-jobs/index.js';
import type { ShopRepository } from '../repositories/shops/index.js';

import type { PortalAccessService } from './portal-access.service.js';

interface CustomerNotificationDependencies {
  customers: Pick<CustomerRepository, 'findById'>;
  shops: Pick<ShopRepository, 'findProfile'>;
  repairJobs: Pick<RepairJobRepository, 'list'>;
  portal: Pick<PortalAccessService, 'shareLink'>;
  mailer: Mailer;
  /** Customer emails come with the portal: they link to it. Omitted: always. */
  isPortalEnabled?: ((shopId: string) => Promise<boolean>) | undefined;
}

/** Tells customers by email how their vehicle is doing, with a link to the portal. */
export class CustomerNotificationService {
  constructor(private readonly dependencies: CustomerNotificationDependencies) {}

  /** Only customers with an email who accepted notifications hear about it. */
  async orderStatusChanged(shopId: string, order: ServiceOrder): Promise<void> {
    const { status } = order;
    if (!isNotifiedStatus(status) || !(await this.isPortalEnabled(shopId))) {
      return;
    }
    const { customers, shops, portal, mailer } = this.dependencies;
    const [customer, shop, repair] = await Promise.all([
      customers.findById(shopId, order.customer.id),
      shops.findProfile(shopId),
      this.repairOf(shopId, order.id),
    ]);
    if (!customer?.email || !customer.notifyOptIn || !shop) {
      return;
    }
    const link = await portal.shareLink(shopId, customer.id, 'email');
    const context = { shop, customerName: customer.name, portalUrl: link.url };
    const stage = repair?.stages.find((candidate) => candidate.order?.id === order.id);
    await mailer.send(
      repair && stage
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
