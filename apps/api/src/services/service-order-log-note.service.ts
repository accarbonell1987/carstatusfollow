import type { MembershipRole } from '../domain/auth.js';
import {
  canChangeLogNote,
  isLogOpen,
  type ServiceOrderLogNote,
} from '../domain/service-order-log-note.js';
import { LogNoteNotYoursError, NotFoundError, OrderLogClosedError } from '../errors.js';
import type { ServiceOrderLogNoteRepository } from '../repositories/service-order-log-notes/index.js';
import type { ServiceOrderRepository } from '../repositories/service-orders/index.js';

/** Who is writing: the note is signed by them and only they, or an owner, change it later. */
export interface LogNoteWriter {
  userId: string;
  role: MembershipRole;
}

/**
 * The notes people leave in an order's log ("Bitácora"). The rest of the log (status changes,
 * photos, notices) already lives in its own tables; these are what a person writes by hand.
 */
export class ServiceOrderLogNoteService {
  constructor(
    private readonly repository: ServiceOrderLogNoteRepository,
    private readonly orders: Pick<ServiceOrderRepository, 'findById'>
  ) {}

  async list(shopId: string, serviceOrderId: string): Promise<ServiceOrderLogNote[]> {
    await this.findOrder(shopId, serviceOrderId);
    return this.repository.listForOrder(shopId, serviceOrderId);
  }

  async add(
    shopId: string,
    serviceOrderId: string,
    text: string,
    writer: LogNoteWriter
  ): Promise<ServiceOrderLogNote> {
    await this.assertOpen(shopId, serviceOrderId);
    return this.repository.create(shopId, serviceOrderId, writer.userId, text);
  }

  async edit(
    shopId: string,
    serviceOrderId: string,
    noteId: string,
    text: string,
    writer: LogNoteWriter
  ): Promise<ServiceOrderLogNote> {
    await this.findChangeable(shopId, serviceOrderId, noteId, writer);
    return this.repository.update(shopId, noteId, text);
  }

  async remove(
    shopId: string,
    serviceOrderId: string,
    noteId: string,
    writer: LogNoteWriter
  ): Promise<void> {
    await this.findChangeable(shopId, serviceOrderId, noteId, writer);
    await this.repository.delete(shopId, noteId);
  }

  private async findChangeable(
    shopId: string,
    serviceOrderId: string,
    noteId: string,
    writer: LogNoteWriter
  ): Promise<ServiceOrderLogNote> {
    await this.assertOpen(shopId, serviceOrderId);
    const note = await this.repository.find(shopId, serviceOrderId, noteId);
    if (!note) {
      throw new NotFoundError('ServiceOrderLogNote', noteId);
    }
    if (!canChangeLogNote(note, writer.userId, writer.role)) {
      throw new LogNoteNotYoursError();
    }
    return note;
  }

  private async assertOpen(shopId: string, serviceOrderId: string): Promise<void> {
    const order = await this.findOrder(shopId, serviceOrderId);
    if (!isLogOpen(order.status)) {
      throw new OrderLogClosedError();
    }
  }

  private async findOrder(shopId: string, serviceOrderId: string) {
    const order = await this.orders.findById(shopId, serviceOrderId);
    if (!order) {
      throw new NotFoundError('ServiceOrder', serviceOrderId);
    }
    return order;
  }
}
