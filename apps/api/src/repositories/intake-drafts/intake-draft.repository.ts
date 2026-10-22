import type { IntakeDraft, IntakeProposal, IntakeUsage } from '../../domain/intake-draft.js';

export interface NewIntakeDraft extends IntakeUsage {
  createdById: string;
  text: string;
  photoCount: number;
  proposal: IntakeProposal;
}

/** Every method takes the shop first: no query exists without it. */
export interface IntakeDraftRepository {
  create(shopId: string, input: NewIntakeDraft): Promise<IntakeDraft>;
  findById(shopId: string, id: string): Promise<IntakeDraft | null>;
  /** Links the draft to the order opened from it; false when it already had one. */
  markUsed(shopId: string, id: string, serviceOrderId: string): Promise<boolean>;
}
