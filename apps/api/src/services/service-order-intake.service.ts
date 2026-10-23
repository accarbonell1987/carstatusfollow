import {
  normalizeDamageZones,
  normalizeWarningLights,
  type IntakeDetails,
  type ServiceOrderIntake,
} from '../domain/service-order-intake.js';
import { NotFoundError } from '../errors.js';
import { blankToNull } from '../lib/text.js';
import type { IntakeDraftRepository } from '../repositories/intake-drafts/index.js';
import type { ServiceOrderIntakeRepository } from '../repositories/service-order-intakes/index.js';
import type { ServiceOrderRepository } from '../repositories/service-orders/index.js';
import type { PhotoStorage } from '../storage/index.js';

/** What a person types at the counter; the transcript only comes from the agent. */
export type IntakeInput = {
  [K in keyof Omit<IntakeDetails, 'transcript' | 'source'>]?: IntakeDetails[K] | undefined;
};

/** A voice note to listen to again: a signed link, valid for a short while. */
export interface VoiceNoteLink {
  url: string;
  contentType: string;
}

interface VoiceNoteSources {
  voiceNotes: Pick<IntakeDraftRepository, 'findAudioForOrder'>;
  storage: Pick<PhotoStorage, 'urlFor'>;
}

/** The reception record of each order: fuel, prior damage, belongings, lights and notes. */
export class ServiceOrderIntakeService {
  constructor(
    private readonly repository: ServiceOrderIntakeRepository,
    private readonly orders: Pick<ServiceOrderRepository, 'findById'>,
    private readonly sources: VoiceNoteSources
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
        damageZones: normalizeDamageZones(input.damageZones),
        belongings: blankToNull(input.belongings),
        warningLights: normalizeWarningLights(input.warningLights ?? []),
        observations: blankToNull(input.observations),
        transcript: dictation ?? current?.transcript ?? null,
        source: dictation ? 'ai' : 'manual',
      },
      userId
    );
  }

  /** The voice note the order was received with; null without one or once it expired. */
  async voiceNote(shopId: string, serviceOrderId: string): Promise<VoiceNoteLink | null> {
    await this.assertOrder(shopId, serviceOrderId);
    const audio = await this.sources.voiceNotes.findAudioForOrder(shopId, serviceOrderId);
    return audio
      ? { url: await this.sources.storage.urlFor(audio.key), contentType: audio.contentType }
      : null;
  }

  private async assertOrder(shopId: string, serviceOrderId: string): Promise<void> {
    if (!(await this.orders.findById(shopId, serviceOrderId))) {
      throw new NotFoundError('ServiceOrder', serviceOrderId);
    }
  }
}
