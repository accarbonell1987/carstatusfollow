import type { IntakeDraft, IntakeProposal, IntakeUsage } from '../../domain/intake-draft.js';
import type {
  ConfirmedReception,
  CorrectableField,
  DraftUsageRow,
  LearnedReception,
} from '../../domain/intake-learning.js';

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

/** An opened draft not yet compared with its order. */
export interface UnsettledDraft {
  id: string;
  serviceOrderId: string;
  usedAt: Date;
  proposal: IntakeProposal;
}

/** The comparison, kept: null confirmed when the order was gone before it was made. */
export interface SettledDraft {
  confirmed: ConfirmedReception | null;
  corrections: CorrectableField[];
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
  /** Opened drafts whose order was opened before this date and are not compared yet. */
  listUnsettled(shopId: string, usedBefore: Date, limit: number): Promise<UnsettledDraft[]>;
  settle(shopId: string, id: string, result: SettledDraft): Promise<void>;
  /** The latest compared drafts whose order still existed, newest first. */
  listLearned(shopId: string, limit: number): Promise<LearnedReception[]>;
  /** Every draft asked for since this date, as the usage panel counts it. */
  listUsage(shopId: string, since: Date): Promise<DraftUsageRow[]>;
}
