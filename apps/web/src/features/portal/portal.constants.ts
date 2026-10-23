import type { IllustrationName } from '@/shared';
import type {
  AppointmentSlot,
  AppointmentStatus,
  MaintenanceDueStatus,
  ServiceOrderStatus,
} from '@/types/entities';

/** Customer wording, not the shop's: "Listo para retirar" says what to do next. */
export const orderStatusLabels: Record<ServiceOrderStatus, string> = {
  received: 'Recibido',
  in_progress: 'En reparación',
  waiting_parts: 'Esperando repuestos',
  finished: 'Listo para retirar',
  delivered: 'Entregado',
  cancelled: 'Cancelado',
};

export const progressSteps = [
  'Recibido',
  'En reparación',
  'Listo para retirar',
  'Entregado',
] as const;

/** What the visit in progress shows: a drawing of where the vehicle is and one line about it. */
export interface OrderStatusScene {
  illustration: IllustrationName;
  /** Work still going on loops; arriving and leaving play once. */
  isLooping: boolean;
  title: string;
}

export const orderStatusScenes: Partial<Record<ServiceOrderStatus, OrderStatusScene>> = {
  received: { illustration: 'orders', isLooping: false, title: 'Recibimos tu vehículo' },
  in_progress: {
    illustration: 'car-repair',
    isLooping: true,
    title: 'Estamos trabajando en tu vehículo',
  },
  waiting_parts: { illustration: 'car-waiting', isLooping: true, title: 'Esperando repuestos' },
  finished: { illustration: 'car-ready', isLooping: false, title: 'Listo para retirar' },
};

/** The drawing next to each appointment, while it has one to show. */
export const appointmentScenes: Partial<Record<AppointmentStatus, IllustrationName>> = {
  requested: 'messages',
  confirmed: 'calendar',
};

export const dueStatusLabels: Record<MaintenanceDueStatus, string> = {
  overdue: 'Vencido',
  due: 'Se acerca',
  upcoming: 'Al día',
};

export const appointmentStatusLabels: Record<AppointmentStatus, string> = {
  requested: 'Esperando respuesta',
  confirmed: 'Confirmado',
  declined: 'No disponible',
  cancelled: 'Cancelado',
};

export const appointmentSlotLabels: Record<AppointmentSlot, string> = {
  morning: 'A la mañana',
  afternoon: 'A la tarde',
};

/** The newest appointments shown; older ones are history the customer rarely needs. */
export const APPOINTMENTS_SHOWN = 5;
