import type { Vehicle } from '../domain/vehicle.js';
import { vehicleRegisteredMessage, type Mailer } from '../mail/index.js';
import type { AuthRepository } from '../repositories/auth/index.js';
import type { CustomerRepository } from '../repositories/customers/index.js';
import type { ShopRepository } from '../repositories/shops/index.js';

interface StaffNotificationDependencies {
  staff: Pick<AuthRepository, 'listOwners' | 'getProfile'>;
  customers: Pick<CustomerRepository, 'findById'>;
  shops: Pick<ShopRepository, 'findProfile'>;
  mailer: Mailer;
}

/** News for the shop's own people, by email. */
export class StaffNotificationService {
  constructor(private readonly dependencies: StaffNotificationDependencies) {}

  /**
   * Every owner hears about each new vehicle, whatever the plan: it is how they follow what
   * comes into the shop. The owner who registered it already knows.
   */
  async vehicleRegistered(
    shopId: string,
    vehicle: Vehicle,
    registeredById: string,
    photoCount: number
  ): Promise<void> {
    const { staff, customers, shops, mailer } = this.dependencies;
    const [owners, registeredBy, customer, shop] = await Promise.all([
      staff.listOwners(shopId),
      staff.getProfile(registeredById, shopId),
      customers.findById(shopId, vehicle.customerId),
      shops.findProfile(shopId),
    ]);
    const recipients = owners.filter((owner) => owner.id !== registeredById);
    await Promise.all(
      recipients.map((owner) =>
        mailer.send(
          vehicleRegisteredMessage(owner.email, {
            shopName: shop?.name ?? 'el taller',
            vehicle,
            customerName: customer?.name ?? 'Sin cliente',
            registeredBy: registeredBy?.user.name ?? 'Alguien del taller',
            photoCount,
          })
        )
      )
    );
  }
}
