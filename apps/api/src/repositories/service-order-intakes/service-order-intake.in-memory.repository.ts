import type { IntakeDetails, ServiceOrderIntake } from '../../domain/service-order-intake.js';

import type { ServiceOrderIntakeRepository } from './service-order-intake.repository.js';

/** In-memory implementation for tests. */
export class ServiceOrderIntakeInMemoryRepository implements ServiceOrderIntakeRepository {
  private readonly intakes = new Map<string, { shopId: string; intake: ServiceOrderIntake }>();
  /** Who saved a record, by user id; tests fill it as the auth repository would. */
  readonly userNames = new Map<string, string>();

  find(shopId: string, serviceOrderId: string): Promise<ServiceOrderIntake | null> {
    const stored = this.intakes.get(serviceOrderId);
    return Promise.resolve(stored?.shopId === shopId ? stored.intake : null);
  }

  findForOrders(
    shopId: string,
    serviceOrderIds: readonly string[]
  ): Promise<Map<string, ServiceOrderIntake>> {
    const found = new Map<string, ServiceOrderIntake>();
    for (const id of serviceOrderIds) {
      const stored = this.intakes.get(id);
      if (stored?.shopId === shopId) {
        found.set(id, stored.intake);
      }
    }
    return Promise.resolve(found);
  }

  save(
    shopId: string,
    serviceOrderId: string,
    details: IntakeDetails,
    updatedById: string | null
  ): Promise<ServiceOrderIntake> {
    const intake = {
      ...details,
      updatedBy: updatedById
        ? { id: updatedById, name: this.userNames.get(updatedById) ?? updatedById }
        : null,
      updatedAt: new Date(),
    };
    this.intakes.set(serviceOrderId, { shopId, intake });
    return Promise.resolve(intake);
  }
}
