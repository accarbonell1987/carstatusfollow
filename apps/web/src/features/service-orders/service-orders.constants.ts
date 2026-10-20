import type { ServiceOrderItemKind, ServiceOrderStatus } from './service-orders.types';

export const PAGE_SIZE = 20;

export const statusLabels: Record<ServiceOrderStatus, string> = {
  received: 'Recibida',
  in_progress: 'En trabajo',
  waiting_parts: 'Esperando repuestos',
  finished: 'Terminada',
  delivered: 'Entregada',
  cancelled: 'Cancelada',
};

/** Statuses in the order work goes through them, for filters and the board. */
export const statusOrder: ServiceOrderStatus[] = [
  'received',
  'in_progress',
  'waiting_parts',
  'finished',
  'delivered',
  'cancelled',
];

/** Mirrors the API's allowed flow; each step with the words on its button. */
export const statusActions: Record<
  ServiceOrderStatus,
  { status: ServiceOrderStatus; label: string; isDestructive?: boolean }[]
> = {
  received: [
    { status: 'in_progress', label: 'Empezar trabajo' },
    { status: 'waiting_parts', label: 'Esperando repuestos' },
    { status: 'cancelled', label: 'Cancelar orden', isDestructive: true },
  ],
  in_progress: [
    { status: 'finished', label: 'Marcar terminada' },
    { status: 'waiting_parts', label: 'Esperando repuestos' },
    { status: 'cancelled', label: 'Cancelar orden', isDestructive: true },
  ],
  waiting_parts: [
    { status: 'in_progress', label: 'Retomar trabajo' },
    { status: 'cancelled', label: 'Cancelar orden', isDestructive: true },
  ],
  finished: [
    { status: 'delivered', label: 'Entregar al cliente' },
    { status: 'in_progress', label: 'Reabrir' },
  ],
  delivered: [],
  cancelled: [],
};

export const itemKindLabels: Record<ServiceOrderItemKind, string> = {
  labor: 'Mano de obra',
  part: 'Repuesto',
};

/** The (+) next to the catalog picker adds what the chosen kind is missing. */
export const newEntryLabels: Record<ServiceOrderItemKind, string> = {
  labor: 'Nuevo servicio',
  part: 'Nuevo repuesto',
};

export const ALL_STATUSES = 'all';

/** The board shows work still in the shop; delivered and cancelled orders live in the list. */
export const boardStatuses: ServiceOrderStatus[] = [
  'received',
  'in_progress',
  'waiting_parts',
  'finished',
];

/** Enough for a busy shop's open work; a column with more says so and links to the list. */
export const BOARD_COLUMN_LIMIT = 100;
