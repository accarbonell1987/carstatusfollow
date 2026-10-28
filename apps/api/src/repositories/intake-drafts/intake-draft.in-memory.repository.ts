import type { IntakeDraft } from '../../domain/intake-draft.js';
import type {
  DraftUsageRow,
  LearnedReception,
  CorrectableField,
  ConfirmedReception,
} from '../../domain/intake-learning.js';

import type {
  IntakeAudio,
  IntakeDraftRepository,
  NewIntakeDraft,
  SettledDraft,
  UnsettledDraft,
} from './intake-draft.repository.js';

type StoredDraft = IntakeDraft &
  Omit<NewIntakeDraft, 'proposal' | 'text' | 'photoCount' | 'transcript'> & {
    audio: IntakeAudio | null;
    usedAt: Date | null;
    confirmed: ConfirmedReception | null;
    corrections: CorrectableField[];
    settledAt: Date | null;
  };

/** In-memory implementation for tests. */
export class IntakeDraftInMemoryRepository implements IntakeDraftRepository {
  readonly drafts: StoredDraft[] = [];

  create(shopId: string, input: NewIntakeDraft): Promise<IntakeDraft> {
    const draft = {
      ...input,
      id: `draft-${String(this.drafts.length + 1)}`,
      shopId,
      serviceOrderId: null,
      audio: null,
      usedAt: null,
      confirmed: null,
      corrections: [],
      settledAt: null,
      createdAt: new Date(),
    };
    this.drafts.push(draft);
    return Promise.resolve(draft);
  }

  findById(shopId: string, id: string): Promise<IntakeDraft | null> {
    return Promise.resolve(this.find(shopId, id) ?? null);
  }

  markUsed(shopId: string, id: string, serviceOrderId: string): Promise<boolean> {
    const draft = this.find(shopId, id);
    if (draft?.serviceOrderId !== null) {
      return Promise.resolve(false);
    }
    draft.serviceOrderId = serviceOrderId;
    draft.usedAt = new Date();
    return Promise.resolve(true);
  }

  attachAudio(shopId: string, id: string, audio: IntakeAudio): Promise<void> {
    const draft = this.find(shopId, id);
    if (draft) {
      draft.audio = audio;
    }
    return Promise.resolve();
  }

  findAudioForOrder(shopId: string, serviceOrderId: string): Promise<IntakeAudio | null> {
    const draft = this.drafts.find(
      (stored) => stored.shopId === shopId && stored.serviceOrderId === serviceOrderId
    );
    return Promise.resolve(draft?.audio ?? null);
  }

  findAudioBefore(date: Date, limit: number): Promise<{ id: string; key: string }[]> {
    return Promise.resolve(
      this.drafts
        .flatMap((draft) =>
          draft.audio && draft.createdAt < date ? [{ id: draft.id, key: draft.audio.key }] : []
        )
        .slice(0, limit)
    );
  }

  clearAudio(ids: readonly string[]): Promise<void> {
    this.drafts.forEach((draft) => {
      if (ids.includes(draft.id)) {
        draft.audio = null;
      }
    });
    return Promise.resolve();
  }

  listUnsettled(shopId: string, usedBefore: Date, limit: number): Promise<UnsettledDraft[]> {
    return Promise.resolve(
      this.drafts
        .flatMap((draft) =>
          draft.shopId === shopId &&
          draft.settledAt === null &&
          draft.serviceOrderId !== null &&
          draft.usedAt !== null &&
          draft.usedAt < usedBefore
            ? [
                {
                  id: draft.id,
                  serviceOrderId: draft.serviceOrderId,
                  usedAt: draft.usedAt,
                  proposal: draft.proposal,
                },
              ]
            : []
        )
        .slice(0, limit)
    );
  }

  settle(shopId: string, id: string, result: SettledDraft): Promise<void> {
    const draft = this.find(shopId, id);
    if (draft) {
      Object.assign(draft, result, { settledAt: new Date() });
    }
    return Promise.resolve();
  }

  listLearned(shopId: string, limit: number): Promise<LearnedReception[]> {
    return Promise.resolve(
      this.drafts
        .filter((draft) => draft.shopId === shopId && draft.settledAt !== null)
        .reverse()
        .flatMap((draft) =>
          draft.confirmed
            ? [
                {
                  text: draft.text,
                  transcript: draft.transcript,
                  photoCount: draft.photoCount,
                  proposal: draft.proposal,
                  confirmed: draft.confirmed,
                  corrections: draft.corrections,
                },
              ]
            : []
        )
        .slice(0, limit)
    );
  }

  listUsage(shopId: string, since: Date): Promise<DraftUsageRow[]> {
    return Promise.resolve(
      this.drafts
        .filter((draft) => draft.shopId === shopId && draft.createdAt >= since)
        .map((draft) => ({
          createdAt: draft.createdAt,
          usedAt: draft.usedAt,
          hasVoice: draft.transcript !== null,
          photoCount: draft.photoCount,
          settled: draft.settledAt !== null,
          corrections: draft.corrections,
          model: draft.model,
          inputTokens: draft.inputTokens,
          outputTokens: draft.outputTokens,
          cacheReadTokens: draft.cacheReadTokens,
        }))
    );
  }

  private find(shopId: string, id: string): StoredDraft | undefined {
    return this.drafts.find((draft) => draft.shopId === shopId && draft.id === id);
  }
}
