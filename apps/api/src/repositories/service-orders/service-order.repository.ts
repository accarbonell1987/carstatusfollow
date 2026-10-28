import type { ConfirmedReception } from '../../domain/intake-learning.js';
import type { Page, PageQuery } from '../../domain/pagination.js';
import type {
  NewServiceOrder,
  ServiceOrder,
  ServiceOrderChanges,
  ServiceOrderItemInput,
  ServiceOrderQuery,
  ServiceOrderStatus,
  ServiceOrderStatusChange,
  ServiceOrderSummary,
} from '../../domain/service-order.js';

/** What the history needs besides the new status, which comes with the changes. */
export interface StatusChangeRecord {
  from: ServiceOrderStatus;
  changedById: string | null;
}

/** Every method takes the shop first: no query exists without it. */
export interface ServiceOrderRepository {
  list(shopId: string, query: PageQuery & ServiceOrderQuery): Promise<Page<ServiceOrderSummary>>;
  findById(shopId: string, id: string): Promise<ServiceOrder | null>;
  /** A vehicle's orders in these statuses, with items, newest first: its service history. */
  listForVehicle(
    shopId: string,
    vehicleId: string,
    statuses: readonly ServiceOrderStatus[]
  ): Promise<ServiceOrder[]>;
  /**
   * Takes the shop's next order number in the same transaction that creates the order, and
   * writes the first history entry (null -> received) in it too.
   */
  create(shopId: string, input: NewServiceOrder): Promise<ServiceOrder>;
  /** Orders created from this instant on, cancelled ones included: what the plan's cap counts. */
  countCreatedSince(shopId: string, since: Date): Promise<number>;
  /**
   * With `statusChange`, the history entry (from `statusChange.from` to `changes.status`) is
   * written in the same transaction as the update.
   */
  update(
    shopId: string,
    id: string,
    changes: ServiceOrderChanges,
    statusChange?: StatusChangeRecord
  ): Promise<ServiceOrder | null>;
  /** The order's status changes, oldest first. */
  listStatusChanges(shopId: string, orderId: string): Promise<ServiceOrderStatusChange[]>;
  delete(shopId: string, id: string): Promise<boolean>;
  /** Item writes return false when the order or item is not in this shop. */
  addItem(
    shopId: string,
    orderId: string,
    item: ServiceOrderItemInput & { lineTotal: number }
  ): Promise<boolean>;
  updateItem(
    shopId: string,
    orderId: string,
    itemId: string,
    item: ServiceOrderItemInput & { lineTotal: number }
  ): Promise<boolean>;
  deleteItem(shopId: string, orderId: string, itemId: string): Promise<boolean>;
  /** The order as it was opened: its items added up to this date, without prices. */
  findReception(
    shopId: string,
    id: string,
    itemsUntil: Date
  ): Promise<Omit<ConfirmedReception, 'intake'> | null>;
  /** Whether any order points at this vehicle or customer, so history is never deleted. */
  hasOrdersFor(
    shopId: string,
    owner: { vehicleId: string } | { customerId: string }
  ): Promise<boolean>;
}
