import type { IntakeDetails, ServiceOrderIntake } from '../../domain/service-order-intake.js';

/** One reception record per order. */
export interface ServiceOrderIntakeRepository {
  find(shopId: string, serviceOrderId: string): Promise<ServiceOrderIntake | null>;
  /** The records of these orders, by order id; orders without one are left out. */
  findForOrders(
    shopId: string,
    serviceOrderIds: readonly string[]
  ): Promise<Map<string, ServiceOrderIntake>>;
  /** Creates the record or replaces it whole. */
  save(
    shopId: string,
    serviceOrderId: string,
    details: IntakeDetails,
    updatedById: string | null
  ): Promise<ServiceOrderIntake>;
}
