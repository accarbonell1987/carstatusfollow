import {
  normalizeWarningLights,
  type IntakeDetails,
  type ServiceOrderIntake,
} from '../domain/service-order-intake.js';
import { NotFoundError } from '../errors.js';
import { blankToNull } from '../lib/text.js';
import type { ServiceOrderIntakeRepository } from '../repositories/service-order-intakes/index.js';
import type { ServiceOrderRepository } from '../repositories/service-orders/index.js';

/** What a person types at the counter; the transcript only comes from the agent. */
export type IntakeInput = {
  [K in keyof Omit<IntakeDetails, 'transcript' | 'source'>]?: IntakeDetails[K] | undefined;
};

/** The reception record of each order: fuel, prior damage, belongings, lights and notes. */
export class ServiceOrderIntakeService {
  constructor(
    private readonly repository: ServiceOrderIntakeRepository,
    private readonly orders: Pick<ServiceOrderRepository, 'findById'>
  ) {}

  /** Null while nobody wrote one down. */
  async get(shopId: string, serviceOrderId: string): Promise<ServiceOrderIntake | null> {
    await this.assertOrder(shopId, serviceOrderId);
    return this.repository.find(shopId, serviceOrderId);
  }

  async save(
    shopId: string,
    serviceOrderId: string,
    input: IntakeInput,
    userId: string | null
  ): Promise<ServiceOrderIntake> {
    await this.assertOrder(shopId, serviceOrderId);
    return this.saveForOrder(shopId, serviceOrderId, input, userId);
  }

  /**
   * Replaces the record with what the person wrote, for an order already checked. A dictation the
   * agent kept stays, so the record still shows where it came from; `dictation` is the text the
   * assistant worked from, when the order opens from its draft.
   */
  async saveForOrder(
    shopId: string,
    serviceOrderId: string,
    input: IntakeInput,
    userId: string | null,
    dictation?: string
  ): Promise<ServiceOrderIntake> {
    const current = dictation ? null : await this.repository.find(shopId, serviceOrderId);
    return this.repository.save(
      shopId,
      serviceOrderId,
      {
        fuelLevel: input.fuelLevel ?? null,
        priorDamage: blankToNull(input.priorDamage),
        belongings: blankToNull(input.belongings),
        warningLights: normalizeWarningLights(input.warningLights ?? []),
        observations: blankToNull(input.observations),
        transcript: dictation ?? current?.transcript ?? null,
        source: dictation ? 'ai' : 'manual',
      },
      userId
    );
  }

  private async assertOrder(shopId: string, serviceOrderId: string): Promise<void> {
    if (!(await this.orders.findById(shopId, serviceOrderId))) {
      throw new NotFoundError('ServiceOrder', serviceOrderId);
    }
  }
}
