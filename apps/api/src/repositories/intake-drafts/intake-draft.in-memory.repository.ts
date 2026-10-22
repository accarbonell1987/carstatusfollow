import type { IntakeDraft } from '../../domain/intake-draft.js';

import type { IntakeDraftRepository, NewIntakeDraft } from './intake-draft.repository.js';

/** In-memory implementation for tests. */
export class IntakeDraftInMemoryRepository implements IntakeDraftRepository {
  readonly drafts: (IntakeDraft & Omit<NewIntakeDraft, 'proposal' | 'text' | 'photoCount'>)[] = [];

  create(shopId: string, input: NewIntakeDraft): Promise<IntakeDraft> {
    const draft = {
      ...input,
      id: `draft-${String(this.drafts.length + 1)}`,
      shopId,
      serviceOrderId: null,
      createdAt: new Date(),
    };
    this.drafts.push(draft);
    return Promise.resolve(draft);
  }

  findById(shopId: string, id: string): Promise<IntakeDraft | null> {
    return Promise.resolve(
      this.drafts.find((draft) => draft.shopId === shopId && draft.id === id) ?? null
    );
  }

  markUsed(shopId: string, id: string, serviceOrderId: string): Promise<boolean> {
    const draft = this.drafts.find((stored) => stored.shopId === shopId && stored.id === id);
    if (draft?.serviceOrderId !== null) {
      return Promise.resolve(false);
    }
    draft.serviceOrderId = serviceOrderId;
    return Promise.resolve(true);
  }
}
