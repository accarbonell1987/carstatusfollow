import {
  BanIcon,
  CheckIcon,
  KeyRoundIcon,
  PackageIcon,
  PlayIcon,
  RotateCcwIcon,
  type LucideIcon,
} from 'lucide-react';

import type { ServiceOrderItemKind, ServiceOrderStatus } from './service-orders.types';

import { orderStatusLabels } from '@/shared';

export const PAGE_SIZE = 20;

export const statusLabels = orderStatusLabels;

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
  { status: ServiceOrderStatus; label: string; icon: LucideIcon; isDestructive?: boolean }[]
> = {
  received: [
    { status: 'in_progress', label: 'Empezar trabajo', icon: PlayIcon },
    { status: 'waiting_parts', label: 'Esperando repuestos', icon: PackageIcon },
    { status: 'cancelled', label: 'Cancelar orden', icon: BanIcon, isDestructive: true },
  ],
  in_progress: [
    { status: 'finished', label: 'Marcar terminada', icon: CheckIcon },
    { status: 'waiting_parts', label: 'Esperando repuestos', icon: PackageIcon },
    { status: 'cancelled', label: 'Cancelar orden', icon: BanIcon, isDestructive: true },
  ],
  waiting_parts: [
    { status: 'in_progress', label: 'Retomar trabajo', icon: PlayIcon },
    { status: 'cancelled', label: 'Cancelar orden', icon: BanIcon, isDestructive: true },
  ],
  finished: [
    { status: 'delivered', label: 'Entregar al cliente', icon: KeyRoundIcon },
    { status: 'in_progress', label: 'Reabrir', icon: RotateCcwIcon },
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
