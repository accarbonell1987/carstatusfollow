import type { IntakeDraft, IntakeProposal, IntakeUsage } from '../../domain/intake-draft.js';

export interface NewIntakeDraft extends IntakeUsage {
  createdById: string;
  text: string;
  transcript: string | null;
  photoCount: number;
  proposal: IntakeProposal;
}

/** Where a draft's voice note lives in the bucket. */
export interface IntakeAudio {
  key: string;
  contentType: string;
}

/** Every method takes the shop first: no query exists without it, but the expiry sweep. */
export interface IntakeDraftRepository {
  create(shopId: string, input: NewIntakeDraft): Promise<IntakeDraft>;
  findById(shopId: string, id: string): Promise<IntakeDraft | null>;
  /** Links the draft to the order opened from it; false when it already had one. */
  markUsed(shopId: string, id: string, serviceOrderId: string): Promise<boolean>;
  attachAudio(shopId: string, id: string, audio: IntakeAudio): Promise<void>;
  /** The voice note of the draft an order opened from; null if it had none or it expired. */
  findAudioForOrder(shopId: string, serviceOrderId: string): Promise<IntakeAudio | null>;
  /** Voice notes recorded before this date, across shops, a batch at a time. */
  findAudioBefore(date: Date, limit: number): Promise<{ id: string; key: string }[]>;
  /** Forgets the voice notes of these drafts once their files are gone; the transcript stays. */
  clearAudio(ids: readonly string[]): Promise<void>;
}
