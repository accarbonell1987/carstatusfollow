import type { MaintenanceDue } from './maintenance.js';
import type { RepairJob } from './repair-job.js';
import type { ServiceOrderIntake } from './service-order-intake.js';
import type { ServiceOrder, ServiceOrderStatus } from './service-order.js';

/** Orders whose work happened: what the totals and the supplies count. */
export const COMPLETED_ORDER_STATUSES: readonly ServiceOrderStatus[] = ['finished', 'delivered'];

/** Every order but the cancelled ones: the visits the vehicle had. */
export const TIMELINE_ORDER_STATUSES: readonly ServiceOrderStatus[] = [
  'received',
  'in_progress',
  'waiting_parts',
  'finished',
  'delivered',
];

/** A part the vehicle used over its visits, added up: "Aceite 5W30: 16 L en 4 órdenes". */
export interface SupplyUse {
  /** The catalog part, or null for a part typed by hand. */
  partId: string | null;
  /** As the most recent order wrote it. */
  description: string;
  quantity: number;
  orderCount: number;
  spent: number;
  lastUsedAt: Date;
}

export interface VehicleTotals {
  /** Completed orders. */
  visitCount: number;
  spent: number;
  labor: number;
  parts: number;
  firstVisitAt: Date | null;
  lastVisitAt: Date | null;
}

export interface TimelineOrder extends ServiceOrder {
  intake: ServiceOrderIntake | null;
}

export interface VehicleTimeline {
  orders: TimelineOrder[];
  /** Null when the plan has no repairs; empty when the vehicle never had one. */
  repairs: RepairJob[] | null;
  /** Null when the plan has no maintenance reminders. */
  upcoming: MaintenanceDue[] | null;
  totals: VehicleTotals;
  supplies: SupplyUse[];
}

const isCompleted = (order: ServiceOrder) => COMPLETED_ORDER_STATUSES.includes(order.status);

const sumOf = (values: number[]) => Math.round(values.reduce((a, b) => a + b, 0) * 100) / 100;

/** What the vehicle cost and how often it came, counting only orders with finished work. */
export function totalsOf(orders: readonly ServiceOrder[]): VehicleTotals {
  const completed = orders.filter(isCompleted);
  const items = completed.flatMap((order) => order.items);
  const dates = completed.map((order) => order.openedAt.getTime());
  return {
    visitCount: completed.length,
    spent: sumOf(completed.map((order) => order.total)),
    labor: sumOf(items.filter((item) => item.kind === 'labor').map((item) => item.lineTotal)),
    parts: sumOf(items.filter((item) => item.kind === 'part').map((item) => item.lineTotal)),
    firstVisitAt: dates.length > 0 ? new Date(Math.min(...dates)) : null,
    lastVisitAt: dates.length > 0 ? new Date(Math.max(...dates)) : null,
  };
}

/**
 * The parts of completed orders, one row per catalog part (or per name, for parts typed by
 * hand), most used first.
 */
export function suppliesOf(orders: readonly ServiceOrder[]): SupplyUse[] {
  const supplies = new Map<string, SupplyUse>();
  const orderIdsByKey = new Map<string, Set<string>>();
  // Oldest first, so the most recent order's wording wins.
  const completed = orders
    .filter(isCompleted)
    .sort((a, b) => a.openedAt.getTime() - b.openedAt.getTime());
  for (const order of completed) {
    for (const item of order.items.filter((each) => each.kind === 'part')) {
      const key = item.partId ?? `name:${item.description.trim().toLowerCase()}`;
      const orderIds = orderIdsByKey.get(key) ?? new Set<string>();
      orderIds.add(order.id);
      orderIdsByKey.set(key, orderIds);
      const current = supplies.get(key);
      supplies.set(key, {
        partId: item.partId,
        description: item.description,
        quantity: sumOf([current?.quantity ?? 0, item.quantity]),
        orderCount: orderIds.size,
        spent: sumOf([current?.spent ?? 0, item.lineTotal]),
        lastUsedAt: order.openedAt,
      });
    }
  }
  return [...supplies.values()].sort(
    (a, b) => b.orderCount - a.orderCount || b.quantity - a.quantity
  );
}
