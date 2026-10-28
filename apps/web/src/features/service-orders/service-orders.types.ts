import {
  formatMoney,
  INVALID_PRICE_MESSAGE,
  REQUIRED_MESSAGE,
  type FieldErrors,
  isIntakeFormEmpty,
  parseMoneyInput,
  parseOdometer,
  toIntakeFormData,
  toIntakeInput,
  type IntakeFormData,
} from '@/shared';
import type { SearchOption } from '@/shared/components';
import type {
  IntakeDraft,
  IntakeProposal,
  ServiceOrder,
  ServiceOrderCreate,
  ServiceOrderItem,
  ServiceOrderItemCreate,
  ServiceOrderItemKind,
  ServiceOrderItemUpdate,
  ServiceOrderStatus,
  ServiceOrderSummary,
} from '@/types/entities';

export { parseOdometer } from '@/shared';

export type {
  ServiceOrder,
  ServiceOrderItem,
  ServiceOrderItemKind,
  ServiceOrderStatus,
  ServiceOrderSummary,
} from '@/types/entities';

/** What the assistant prepared, kept with the form until the order opens. */
export interface OrderDraft {
  id: string;
  proposal: IntakeProposal;
  /** The suggested items the person keeps, by position. */
  selectedItems: number[];
}

/** The reception form. Plain strings keep every input controlled. */
export interface OpenOrderFormData {
  vehicle: SearchOption | null;
  odometerIn: string;
  complaint: string;
  intake: IntakeFormData;
  /** Set when the assistant prepared the reception. */
  draft: OrderDraft | null;
}

/** The form as the assistant filled it: every suggested item starts selected. */
export function toOpenOrderForm(draft: IntakeDraft): OpenOrderFormData {
  const { proposal } = draft;
  return {
    vehicle: proposal.vehicle
      ? {
          id: proposal.vehicle.id,
          label: describeVehicle(proposal.vehicle),
        }
      : null,
    odometerIn: proposal.odometer === null ? '' : String(proposal.odometer),
    complaint: proposal.complaint ?? '',
    intake: toIntakeFormData(proposal.intake),
    draft: {
      id: draft.id,
      proposal,
      selectedItems: proposal.items.map((_item, index) => index),
    },
  };
}

/** The suggested items the person kept; something new goes in at 0 for the shop to price. */
export function toDraftItemCreates(draft: OrderDraft): ServiceOrderItemCreate[] {
  return draft.proposal.items
    .filter((_item, index) => draft.selectedItems.includes(index))
    .map((item) => ({
      kind: item.kind,
      serviceTypeId: item.serviceTypeId,
      partId: item.partId,
      description: item.description,
      quantity: item.quantity,
      unitPrice: item.unitPrice ?? 0,
    }));
}

export function isOpenOrderFormComplete(form: OpenOrderFormData): boolean {
  return Object.keys(validateOpenOrderForm(form)).length === 0;
}

export function validateOpenOrderForm(form: OpenOrderFormData): FieldErrors<OpenOrderFormData> {
  const odometer = parseOdometer(form.odometerIn);
  return {
    ...(form.vehicle === null ? { vehicle: REQUIRED_MESSAGE } : {}),
    ...(odometer === null || odometer === undefined
      ? { odometerIn: REQUIRED_MESSAGE }
      : odometer > 99999999
        ? { odometerIn: 'Máximo 99.999.999 km.' }
        : {}),
  };
}

export function toServiceOrderCreate(form: OpenOrderFormData): ServiceOrderCreate {
  return {
    vehicleId: form.vehicle?.id ?? '',
    odometerIn: parseOdometer(form.odometerIn) ?? null,
    complaint: form.complaint || null,
    notes: form.draft?.proposal.notes ?? null,
    ...(isIntakeFormEmpty(form.intake) ? {} : { intake: toIntakeInput(form.intake) }),
    ...(form.draft ? { intakeDraftId: form.draft.id } : {}),
  };
}

/** The item dialog: labor or a part, optionally picked from the catalog. */
export interface ItemFormData {
  kind: ServiceOrderItemKind;
  catalogEntry: SearchOption | null;
  description: string;
  quantity: string;
  unitPrice: string;
}

export function isItemFormComplete(form: ItemFormData): boolean {
  return Object.keys(validateItemForm(form)).length === 0;
}

export function validateItemForm(form: ItemFormData): FieldErrors<ItemFormData> {
  return {
    ...(!form.description.trim()
      ? { description: REQUIRED_MESSAGE }
      : form.description.length > 300
        ? { description: 'Máximo 300 caracteres.' }
        : {}),
    ...(parseQuantity(form.quantity) === null ? { quantity: REQUIRED_MESSAGE } : {}),
    ...(parseMoneyInput(form.unitPrice) === null ? { unitPrice: INVALID_PRICE_MESSAGE } : {}),
  };
}

export function toItemCreate(form: ItemFormData): ServiceOrderItemCreate {
  const catalogId = form.catalogEntry?.id ?? null;
  return {
    kind: form.kind,
    serviceTypeId: form.kind === 'labor' ? catalogId : null,
    partId: form.kind === 'part' ? catalogId : null,
    description: form.description,
    quantity: parseQuantity(form.quantity) ?? 1,
    unitPrice: parseMoneyInput(form.unitPrice) ?? 0,
  };
}

export function toItemUpdate(form: ItemFormData): ServiceOrderItemUpdate {
  return {
    description: form.description,
    quantity: parseQuantity(form.quantity) ?? 1,
    unitPrice: parseMoneyInput(form.unitPrice) ?? 0,
  };
}

export function toItemFormData(item: ServiceOrderItem): ItemFormData {
  return {
    kind: item.kind,
    catalogEntry: null,
    description: item.description,
    quantity: formatDecimalInput(item.quantity),
    unitPrice: formatDecimalInput(item.unitPrice),
  };
}

/** A positive quantity with up to two decimals ("1,5"); null when it is not one. */
export function parseQuantity(text: string): number | null {
  const normalized = text.trim().replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(normalized) || Number(normalized) <= 0) {
    return null;
  }
  return Number(normalized);
}

export function formatDecimalInput(value: number): string {
  return String(value).replace('.', ',');
}

export function describeVehicle(vehicle: ServiceOrderSummary['vehicle']): string {
  const name = `${vehicle.make} ${vehicle.model}`;
  return vehicle.plate ? `${name} · ${vehicle.plate}` : name;
}

/**
 * What the shop tells the customer about the order, by status, ready to send by WhatsApp.
 * The person sending it can still edit it before pressing send.
 */
export function describeOrderForCustomer(
  order: Pick<ServiceOrder, 'number' | 'status' | 'total' | 'vehicle' | 'customer'>,
  shopName: string,
  currency: string
): string {
  const vehicle = order.vehicle.plate
    ? `${order.vehicle.make} ${order.vehicle.model} patente ${order.vehicle.plate}`
    : `${order.vehicle.make} ${order.vehicle.model}`;
  const number = `orden #${String(order.number)}`;
  const news: Record<ServiceOrderStatus, string> = {
    received: `Recibimos tu ${vehicle} (${number}). Te avisamos cuando tengamos novedades.`,
    in_progress: `Ya estamos trabajando en tu ${vehicle} (${number}). Te avisamos cuando esté listo.`,
    waiting_parts: `Tu ${vehicle} (${number}) está esperando repuestos. Te avisamos apenas lleguen.`,
    finished: `Tu ${vehicle} ya está listo para retirar (${number}). Total: ${formatMoney(order.total, currency)}.`,
    delivered: `Gracias por confiarnos tu ${vehicle}. Cualquier consulta sobre la ${number}, escribinos.`,
    cancelled: `Te escribimos por la ${number} de tu ${vehicle}.`,
  };
  return `Hola ${order.customer.name}, te escribimos de ${shopName}. ${news[order.status]}`;
}

export function isOrderEditable(status: ServiceOrderStatus): boolean {
  return status === 'received' || status === 'in_progress' || status === 'waiting_parts';
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** How long an order has been in the shop, in the words a front desk would use. */
export function describeTimeInShop(openedAt: string, now: Date): string {
  const days = Math.floor((now.getTime() - new Date(openedAt).getTime()) / DAY_MS);
  if (days <= 0) {
    return 'Hoy';
  }
  if (days === 1) {
    return 'Hace 1 día';
  }
  return `Hace ${String(days)} días`;
}
