import type { ServiceOrderLogNote } from '../../domain/service-order-log-note.js';

import type { ServiceOrderLogNoteRepository } from './service-order-log-note.repository.js';

interface StoredNote {
  shopId: string;
  serviceOrderId: string;
  note: ServiceOrderLogNote;
}

/** In-memory implementation for tests. */
export class ServiceOrderLogNoteInMemoryRepository implements ServiceOrderLogNoteRepository {
  private readonly notes: StoredNote[] = [];
  private nextId = 1;
  /** Who wrote a note, by user id; tests fill it as the auth repository would. */
  readonly userNames = new Map<string, string>();

  listForOrder(shopId: string, serviceOrderId: string): Promise<ServiceOrderLogNote[]> {
    return Promise.resolve(
      this.notes
        .filter((stored) => stored.shopId === shopId && stored.serviceOrderId === serviceOrderId)
        .map((stored) => stored.note)
    );
  }

  find(shopId: string, serviceOrderId: string, id: string): Promise<ServiceOrderLogNote | null> {
    const stored = this.notes.find(
      (candidate) =>
        candidate.shopId === shopId &&
        candidate.serviceOrderId === serviceOrderId &&
        candidate.note.id === id
    );
    return Promise.resolve(stored?.note ?? null);
  }

  create(
    shopId: string,
    serviceOrderId: string,
    authorId: string,
    text: string
  ): Promise<ServiceOrderLogNote> {
    const note = {
      id: `log-note-${String(this.nextId++)}`,
      author: { id: authorId, name: this.userNames.get(authorId) ?? authorId },
      text,
      createdAt: new Date(),
      editedAt: null,
    };
    this.notes.push({ shopId, serviceOrderId, note });
    return Promise.resolve(note);
  }

  update(shopId: string, id: string, text: string): Promise<ServiceOrderLogNote> {
    const stored = this.notes.find(
      (candidate) => candidate.shopId === shopId && candidate.note.id === id
    );
    if (!stored) {
      return Promise.reject(new Error(`No log note ${id}`));
    }
    stored.note = { ...stored.note, text, editedAt: new Date() };
    return Promise.resolve(stored.note);
  }

  delete(shopId: string, id: string): Promise<void> {
    const index = this.notes.findIndex(
      (candidate) => candidate.shopId === shopId && candidate.note.id === id
    );
    if (index !== -1) {
      this.notes.splice(index, 1);
    }
    return Promise.resolve();
  }
}
