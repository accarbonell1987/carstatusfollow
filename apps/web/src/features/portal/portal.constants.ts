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

export const progressSteps = ['Recibido', 'En reparación', 'Listo para retirar'] as const;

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
