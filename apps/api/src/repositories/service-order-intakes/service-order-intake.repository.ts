import type { IntakeDetails, ServiceOrderIntake } from '../../domain/service-order-intake.js';

/** One reception record per order. */
export interface ServiceOrderIntakeRepository {
  find(shopId: string, serviceOrderId: string): Promise<ServiceOrderIntake | null>;
  /** Creates the record or replaces it whole. */
  save(
    shopId: string,
    serviceOrderId: string,
    details: IntakeDetails,
    updatedById: string | null
  ): Promise<ServiceOrderIntake>;
}
