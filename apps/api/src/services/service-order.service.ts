import type { Page, PageQuery } from '../domain/pagination.js';
import {
  allowedStatusChanges,
  isOrderEditable,
  lineTotalOf,
  totalsOf,
  type ServiceOrder,
  type ServiceOrderChanges,
  type ServiceOrderDetails,
  type ServiceOrderItemInput,
  type ServiceOrderItemKind,
  type ServiceOrderQuery,
  type ServiceOrderStatus,
  type ServiceOrderStatusChange,
  type ServiceOrderSummary,
} from '../domain/service-order.js';
import { combineDictation } from '../domain/transcription.js';
import {
  InvalidStatusChangeError,
  NotFoundError,
  OrderLockedError,
  IntakeDraftUsedError,
  OrderNotDeletableError,
  ValidationError,
} from '../errors.js';
import { blankToNull } from '../lib/text.js';
import type { IntakeDraftRepository } from '../repositories/intake-drafts/index.js';
import type { PartRepository } from '../repositories/parts/index.js';
import type {
  ServiceOrderRepository,
  StatusChangeRecord,
} from '../repositories/service-orders/index.js';
import type { ServiceTypeRepository } from '../repositories/service-types/index.js';
import type { VehicleRepository } from '../repositories/vehicles/index.js';

import type { CustomerNotificationService } from './customer-notification.service.js';
import type { MaintenanceDueService } from './maintenance-due.service.js';
import type { PlanUsageService } from './plan-usage.service.js';
import type { IntakeInput, ServiceOrderIntakeService } from './service-order-intake.service.js';
import type { ServiceOrderPhotoService } from './service-order-photo.service.js';

export interface OpenServiceOrder {
  vehicleId: string;
  /** Left out, it follows the shop's setting. */
  notifyCustomer?: boolean | undefined;
  odometerIn: number | null;
  complaint: string | null;
  notes: string | null;
  /** What the shop wrote down at the counter, when it did. */
  intake?: IntakeInput | undefined;
  /** Who opened it; the reception record is signed with it. */
  openedById?: string | null | undefined;
  /** The assistant's draft it opens from: the order is linked to it and keeps its text. */
  intakeDraftId?: string | undefined;
}

/** An item as people add it: catalog references fill in what they leave out. */
export interface ServiceOrderItemRequest {
  kind: ServiceOrderItemKind;
  serviceTypeId?: string | null | undefined;
  partId?: string | null | undefined;
  description?: string | null | undefined;
  quantity: number;
  unitPrice?: number | undefined;
}

export type ServiceOrderItemChanges = Partial<
  Pick<ServiceOrderItemInput, 'description' | 'quantity' | 'unitPrice'>
>;

interface ServiceOrderDependencies {
  vehicles: Pick<VehicleRepository, 'findById' | 'recordOdometer'>;
  serviceTypes: Pick<ServiceTypeRepository, 'findById'>;
  parts: Pick<PartRepository, 'findById'>;
  /** Photo files live outside the database; deleting an order removes them first. */
  photos: Pick<ServiceOrderPhotoService, 'removeAllFor'>;
  /** Finishing an order moves the vehicle's maintenance reminders forward. */
  maintenance: Pick<MaintenanceDueService, 'recordFinishedOrder'>;
  /** Status changes are emailed to the customer, as the shop and the order say. */
  notifications: Pick<CustomerNotificationService, 'orderStatusChanged' | 'settings'>;
  intakes: Pick<ServiceOrderIntakeService, 'saveForOrder'>;
  drafts: Pick<IntakeDraftRepository, 'findById' | 'markUsed'>;
  /** The plan caps the orders opened each month. */
  planUsage: Pick<PlanUsageService, 'assertCanOpenOrder'>;
}

export class ServiceOrderService {
  constructor(
    private readonly repository: ServiceOrderRepository,
    private readonly dependencies: ServiceOrderDependencies
  ) {}

  list(shopId: string, query: PageQuery & ServiceOrderQuery): Promise<Page<ServiceOrderSummary>> {
    return this.repository.list(shopId, query);
  }

  async get(shopId: string, id: string): Promise<ServiceOrder> {
    const order = await this.repository.findById(shopId, id);
    if (!order) {
      throw new NotFoundError('ServiceOrder', id);
    }
    return order;
  }

  /** Opens an order for a vehicle of this shop; its current owner becomes the customer. */
  async open(shopId: string, input: OpenServiceOrder): Promise<ServiceOrder> {
    const vehicle = await this.dependencies.vehicles.findById(shopId, input.vehicleId);
    if (!vehicle) {
      throw new NotFoundError('Vehicle', input.vehicleId);
    }
    await this.dependencies.planUsage.assertCanOpenOrder(shopId);
    const draft = input.intakeDraftId ? await this.unusedDraft(shopId, input.intakeDraftId) : null;
    const notifyCustomer =
      input.notifyCustomer ??
      (await this.dependencies.notifications.settings(shopId)).isOnByDefault;
    const order = await this.repository.create(shopId, {
      vehicleId: vehicle.id,
      customerId: vehicle.customerId,
      notifyCustomer,
      odometerIn: input.odometerIn,
      complaint: blankToNull(input.complaint),
      notes: blankToNull(input.notes),
      openedById: input.openedById ?? null,
    });
    if (draft && !(await this.dependencies.drafts.markUsed(shopId, draft.id, order.id))) {
      // Someone opened another order from it in the meantime; this one stays, unlinked.
      console.warn(`Intake draft ${draft.id} was already used; order ${order.id} is not linked`);
    }
    if (input.intake || draft) {
      await this.dependencies.intakes.saveForOrder(
        shopId,
        order.id,
        input.intake ?? {},
        input.openedById ?? null,
        draft ? combineDictation(draft.transcript, draft.text) : undefined
      );
    }
    await this.recordOdometer(shopId, vehicle.id, input.odometerIn);
    await this.notifyCustomer(shopId, order);
    return order;
  }

  private async unusedDraft(shopId: string, id: string) {
    const draft = await this.dependencies.drafts.findById(shopId, id);
    if (!draft) {
      throw new NotFoundError('IntakeDraft', id);
    }
    if (draft.serviceOrderId !== null) {
      throw new IntakeDraftUsedError();
    }
    return draft;
  }

  /** Notes and diagnosis can be written at any time; tax changes the total, so it locks. */
  async updateDetails(
    shopId: string,
    id: string,
    changes: Partial<ServiceOrderDetails>
  ): Promise<ServiceOrder> {
    const order = await this.get(shopId, id);
    const update: ServiceOrderChanges = {};
    if (changes.notifyCustomer !== undefined) {
      update.notifyCustomer = changes.notifyCustomer;
    }
    if (changes.complaint !== undefined) {
      update.complaint = blankToNull(changes.complaint);
    }
    if (changes.diagnosis !== undefined) {
      update.diagnosis = blankToNull(changes.diagnosis);
    }
    if (changes.notes !== undefined) {
      update.notes = blankToNull(changes.notes);
    }
    if (changes.odometerIn !== undefined) {
      update.odometerIn = changes.odometerIn;
    }
    if (changes.tax !== undefined && changes.tax !== order.tax) {
      this.assertEditable(order);
      update.tax = changes.tax;
      update.total = totalsOf(order.items, changes.tax).total;
    }
    const updated = await this.save(shopId, id, update);
    await this.recordOdometer(shopId, order.vehicle.id, changes.odometerIn ?? null);
    return updated;
  }

  /** How the order moved through its statuses, oldest first. */
  async statusHistory(shopId: string, id: string): Promise<ServiceOrderStatusChange[]> {
    const order = await this.get(shopId, id);
    return this.repository.listStatusChanges(shopId, order.id);
  }

  async changeStatus(
    shopId: string,
    id: string,
    status: ServiceOrderStatus,
    changedById: string | null = null
  ): Promise<ServiceOrder> {
    const order = await this.get(shopId, id);
    if (!allowedStatusChanges[order.status].includes(status)) {
      throw new InvalidStatusChangeError(order.status, status);
    }
    const update: ServiceOrderChanges = { status };
    if (status === 'finished') {
      update.finishedAt = new Date();
    } else if (status === 'delivered') {
      update.deliveredAt = new Date();
    } else if (order.status === 'finished') {
      // Reopened: the work is no longer finished.
      update.finishedAt = null;
    }
    const updated = await this.save(shopId, id, update, { from: order.status, changedById });
    if (status === 'finished' && updated.finishedAt) {
      await this.dependencies.maintenance.recordFinishedOrder(shopId, {
        vehicleId: updated.vehicle.id,
        finishedAt: updated.finishedAt,
        odometer: updated.odometerIn,
        serviceTypeIds: updated.items.flatMap((item) =>
          item.serviceTypeId ? [item.serviceTypeId] : []
        ),
      });
    }
    await this.notifyCustomer(shopId, updated);
    return updated;
  }

  /** The change stands even when the email cannot go out: the shop already made it. */
  private async notifyCustomer(shopId: string, order: ServiceOrder): Promise<void> {
    await this.dependencies.notifications
      .orderStatusChanged(shopId, order)
      .catch((error: unknown) => {
        console.error(`Could not email the customer about order ${order.id}:`, error);
      });
  }

  /** Orders with history stay; only an untouched or cancelled order can go. */
  async delete(shopId: string, id: string): Promise<void> {
    const order = await this.get(shopId, id);
    if (order.status !== 'received' && order.status !== 'cancelled') {
      throw new OrderNotDeletableError();
    }
    await this.dependencies.photos.removeAllFor(shopId, id);
    await this.repository.delete(shopId, id);
  }

  async addItem(
    shopId: string,
    orderId: string,
    request: ServiceOrderItemRequest
  ): Promise<ServiceOrder> {
    this.assertEditable(await this.get(shopId, orderId));
    const item = await this.resolveItem(shopId, request);
    await this.repository.addItem(shopId, orderId, { ...item, lineTotal: lineTotalOf(item) });
    return this.refreshTotals(shopId, orderId);
  }

  async updateItem(
    shopId: string,
    orderId: string,
    itemId: string,
    changes: ServiceOrderItemChanges
  ): Promise<ServiceOrder> {
    const order = await this.get(shopId, orderId);
    this.assertEditable(order);
    const current = order.items.find((item) => item.id === itemId);
    if (!current) {
      throw new NotFoundError('ServiceOrderItem', itemId);
    }
    const { id: _id, lineTotal: _lineTotal, ...input } = current;
    const item = withDescription({ ...input, ...changes });
    await this.repository.updateItem(shopId, orderId, itemId, {
      ...item,
      lineTotal: lineTotalOf(item),
    });
    return this.refreshTotals(shopId, orderId);
  }

  async removeItem(shopId: string, orderId: string, itemId: string): Promise<ServiceOrder> {
    this.assertEditable(await this.get(shopId, orderId));
    if (!(await this.repository.deleteItem(shopId, orderId, itemId))) {
      throw new NotFoundError('ServiceOrderItem', itemId);
    }
    return this.refreshTotals(shopId, orderId);
  }

  /** Copies name and price from the catalog when the request leaves them out. */
  private async resolveItem(
    shopId: string,
    { kind, serviceTypeId, partId, description, quantity, unitPrice }: ServiceOrderItemRequest
  ): Promise<ServiceOrderItemInput> {
    if ((kind === 'labor' && partId) || (kind === 'part' && serviceTypeId)) {
      throw new ValidationError('Labor items reference service types; part items reference parts');
    }
    let fromCatalog: { name: string; price: number } | null = null;
    if (serviceTypeId) {
      const serviceType = await this.dependencies.serviceTypes.findById(shopId, serviceTypeId);
      if (!serviceType) {
        throw new NotFoundError('ServiceType', serviceTypeId);
      }
      fromCatalog = { name: serviceType.name, price: serviceType.defaultLaborPrice };
    }
    if (partId) {
      const part = await this.dependencies.parts.findById(shopId, partId);
      if (!part) {
        throw new NotFoundError('Part', partId);
      }
      fromCatalog = { name: part.name, price: part.unitPrice };
    }
    return withDescription({
      kind,
      serviceTypeId: serviceTypeId ?? null,
      partId: partId ?? null,
      description: blankToNull(description) ?? fromCatalog?.name ?? '',
      quantity,
      unitPrice: unitPrice ?? fromCatalog?.price ?? 0,
    });
  }

  private async refreshTotals(shopId: string, orderId: string): Promise<ServiceOrder> {
    const order = await this.get(shopId, orderId);
    return this.save(shopId, orderId, totalsOf(order.items, order.tax));
  }

  private async save(
    shopId: string,
    id: string,
    changes: ServiceOrderChanges,
    statusChange?: StatusChangeRecord
  ): Promise<ServiceOrder> {
    const updated = await this.repository.update(shopId, id, changes, statusChange);
    if (!updated) {
      throw new NotFoundError('ServiceOrder', id);
    }
    return updated;
  }

  private assertEditable(order: ServiceOrder): void {
    if (!isOrderEditable(order.status)) {
      throw new OrderLockedError();
    }
  }

  private async recordOdometer(shopId: string, vehicleId: string, reading: number | null) {
    if (reading !== null) {
      await this.dependencies.vehicles.recordOdometer(shopId, vehicleId, reading);
    }
  }
}

function withDescription<T extends { description: string }>(item: T): T {
  const description = item.description.trim();
  if (description === '') {
    throw new ValidationError('An item needs a description or a catalog reference');
  }
  return { ...item, description };
}
