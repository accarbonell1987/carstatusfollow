export type ServiceOrderStatus =
  'received' | 'in_progress' | 'waiting_parts' | 'finished' | 'delivered' | 'cancelled';

export type ServiceOrderItemKind = 'labor' | 'part';

export interface ServiceOrderItem {
  id: string;
  kind: ServiceOrderItemKind;
  serviceTypeId: string | null;
  partId: string | null;
  description: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

/** What a list row shows. */
export interface ServiceOrderSummary {
  id: string;
  number: number;
  status: ServiceOrderStatus;
  vehicle: { id: string; make: string; model: string; plate: string | null };
  customer: { id: string; name: string; phone: string | null };
  complaint: string | null;
  total: number;
  openedAt: Date;
  updatedAt: Date;
}

export interface ServiceOrder extends ServiceOrderSummary {
  /** Whether status changes email the customer. */
  notifyCustomer: boolean;
  odometerIn: number | null;
  diagnosis: string | null;
  notes: string | null;
  subtotal: number;
  tax: number;
  finishedAt: Date | null;
  deliveredAt: Date | null;
  createdAt: Date;
  items: ServiceOrderItem[];
}

export interface ServiceOrderQuery {
  status?: ServiceOrderStatus | undefined;
  vehicleId?: string | undefined;
  customerId?: string | undefined;
}

/** One move between statuses. `from` is null on the first entry: the order was just opened. */
export interface ServiceOrderStatusChange {
  id: string;
  from: ServiceOrderStatus | null;
  to: ServiceOrderStatus;
  changedBy: { id: string; name: string } | null;
  at: Date;
}

/** What opening an order needs. The customer comes from the vehicle. */
export interface NewServiceOrder {
  vehicleId: string;
  customerId: string;
  notifyCustomer: boolean;
  odometerIn: number | null;
  complaint: string | null;
  notes: string | null;
  /** Who opened it; the first history entry is signed with it. */
  openedById?: string | null | undefined;
}

/** Header fields people edit while the order is open. */
export interface ServiceOrderDetails {
  notifyCustomer: boolean;
  odometerIn: number | null;
  complaint: string | null;
  diagnosis: string | null;
  notes: string | null;
  tax: number;
}

/** Everything the repository writes on the order row itself. */
export interface ServiceOrderChanges extends Partial<ServiceOrderDetails> {
  status?: ServiceOrderStatus;
  finishedAt?: Date | null;
  deliveredAt?: Date | null;
  subtotal?: number;
  total?: number;
}

export interface ServiceOrderItemInput {
  kind: ServiceOrderItemKind;
  serviceTypeId: string | null;
  partId: string | null;
  description: string;
  quantity: number;
  unitPrice: number;
}

/**
 * Where each status may go next. Finished can reopen to in_progress when something was
 * missed; delivered and cancelled are final.
 */
export const allowedStatusChanges: Record<ServiceOrderStatus, readonly ServiceOrderStatus[]> = {
  received: ['in_progress', 'waiting_parts', 'cancelled'],
  in_progress: ['waiting_parts', 'finished', 'cancelled'],
  waiting_parts: ['in_progress', 'cancelled'],
  finished: ['delivered', 'in_progress'],
  delivered: [],
  cancelled: [],
};

/** Items and prices can change only while the work is not done. */
export function isOrderEditable(status: ServiceOrderStatus): boolean {
  return status === 'received' || status === 'in_progress' || status === 'waiting_parts';
}

export function roundMoney(amount: number): number {
  return Math.round(amount * 100) / 100;
}

export function lineTotalOf({
  quantity,
  unitPrice,
}: Pick<ServiceOrderItemInput, 'quantity' | 'unitPrice'>): number {
  return roundMoney(quantity * unitPrice);
}

export function totalsOf(
  items: readonly Pick<ServiceOrderItem, 'lineTotal'>[],
  tax: number
): { subtotal: number; total: number } {
  const subtotal = roundMoney(items.reduce((sum, item) => sum + item.lineTotal, 0));
  return { subtotal, total: roundMoney(subtotal + tax) };
}
