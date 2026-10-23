import type { ServiceOrderLogNote } from '../../domain/service-order-log-note.js';

/** The notes people leave in an order's log. */
export interface ServiceOrderLogNoteRepository {
  /** Oldest first. */
  listForOrder(shopId: string, serviceOrderId: string): Promise<ServiceOrderLogNote[]>;
  find(shopId: string, serviceOrderId: string, id: string): Promise<ServiceOrderLogNote | null>;
  create(
    shopId: string,
    serviceOrderId: string,
    authorId: string,
    text: string
  ): Promise<ServiceOrderLogNote>;
  /** Replaces the text and marks the note as edited. */
  update(shopId: string, id: string, text: string): Promise<ServiceOrderLogNote>;
  delete(shopId: string, id: string): Promise<void>;
}
