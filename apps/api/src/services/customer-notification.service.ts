import type { Appointment } from '../domain/appointment.js';
import type { ServiceOrder } from '../domain/service-order.js';
import {
  appointmentAnsweredMessage,
  isNotifiedStatus,
  orderStatusMessage,
  type Mailer,
} from '../mail/index.js';
import type { CustomerRepository } from '../repositories/customers/index.js';
import type { ShopRepository } from '../repositories/shops/index.js';

import type { PortalAccessService } from './portal-access.service.js';

interface CustomerNotificationDependencies {
  customers: Pick<CustomerRepository, 'findById'>;
  shops: Pick<ShopRepository, 'findProfile'>;
  portal: Pick<PortalAccessService, 'shareLink'>;
  mailer: Mailer;
}

/** Tells customers by email how their vehicle is doing, with a link to the portal. */
export class CustomerNotificationService {
  constructor(private readonly dependencies: CustomerNotificationDependencies) {}

  /** Only customers with an email who accepted notifications hear about it. */
  async orderStatusChanged(shopId: string, order: ServiceOrder): Promise<void> {
    const { status } = order;
    if (!isNotifiedStatus(status)) {
      return;
    }
    const { customers, shops, portal, mailer } = this.dependencies;
    const [customer, shop] = await Promise.all([
      customers.findById(shopId, order.customer.id),
      shops.findProfile(shopId),
    ]);
    if (!customer?.email || !customer.notifyOptIn || !shop) {
      return;
    }
    const link = await portal.shareLink(shopId, customer.id);
    await mailer.send(
      orderStatusMessage(
        { shopName: shop.name, customerName: customer.name, portalUrl: link.url },
        { to: customer.email },
        { ...order, status },
        shop.currency
      )
    );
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
    const { shops, portal, mailer } = this.dependencies;
    const shop = await shops.findProfile(shopId);
    if (!shop) {
      return;
    }
    const link = await portal.shareLink(shopId, customer.id);
    await mailer.send(
      appointmentAnsweredMessage(
        { shopName: shop.name, customerName: customer.name, portalUrl: link.url },
        { to: customer.email },
        { ...appointment, status },
        shop.timezone
      )
    );
  }
}
