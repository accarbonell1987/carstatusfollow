import type { Page, PageQuery } from '../../domain/pagination.js';
import type {
  NewServiceOrder,
  ServiceOrder,
  ServiceOrderChanges,
  ServiceOrderItemInput,
  ServiceOrderQuery,
  ServiceOrderStatus,
  ServiceOrderSummary,
} from '../../domain/service-order.js';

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
  /** Takes the shop's next order number in the same transaction that creates the order. */
  create(shopId: string, input: NewServiceOrder): Promise<ServiceOrder>;
  update(shopId: string, id: string, changes: ServiceOrderChanges): Promise<ServiceOrder | null>;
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
  /** Whether any order points at this vehicle or customer, so history is never deleted. */
  hasOrdersFor(
    shopId: string,
    owner: { vehicleId: string } | { customerId: string }
  ): Promise<boolean>;
}
