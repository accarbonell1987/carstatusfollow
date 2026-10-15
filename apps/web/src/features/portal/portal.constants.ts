import type { MaintenanceDueStatus, ServiceOrderStatus } from './portal.types';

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
