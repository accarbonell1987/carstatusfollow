import type { ServiceOrderLogNote } from '../../domain/service-order-log-note.js';
import type { PrismaClient } from '../../generated/prisma/client.js';

import type { ServiceOrderLogNoteRepository } from './service-order-log-note.repository.js';

const noteSelect = {
  id: true,
  text: true,
  createdAt: true,
  editedAt: true,
  author: { select: { id: true, name: true } },
} as const;

export class ServiceOrderLogNotePrismaRepository implements ServiceOrderLogNoteRepository {
  constructor(private readonly database: PrismaClient) {}

  listForOrder(shopId: string, serviceOrderId: string): Promise<ServiceOrderLogNote[]> {
    return this.database.serviceOrderLogNote.findMany({
      where: { shopId, serviceOrderId },
      select: noteSelect,
      orderBy: { createdAt: 'asc' },
    });
  }

  find(shopId: string, serviceOrderId: string, id: string): Promise<ServiceOrderLogNote | null> {
    return this.database.serviceOrderLogNote.findFirst({
      where: { id, shopId, serviceOrderId },
      select: noteSelect,
    });
  }

  create(
    shopId: string,
    serviceOrderId: string,
    authorId: string,
    text: string
  ): Promise<ServiceOrderLogNote> {
    return this.database.serviceOrderLogNote.create({
      data: { shopId, serviceOrderId, authorId, text },
      select: noteSelect,
    });
  }

  update(shopId: string, id: string, text: string): Promise<ServiceOrderLogNote> {
    return this.database.serviceOrderLogNote.update({
      where: { id, shopId },
      data: { text, editedAt: new Date() },
      select: noteSelect,
    });
  }

  async delete(shopId: string, id: string): Promise<void> {
    await this.database.serviceOrderLogNote.deleteMany({ where: { id, shopId } });
  }
}
