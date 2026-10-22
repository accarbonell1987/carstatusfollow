import type { MaintenanceDueStatus, ServiceOrderStatus } from '@/types/entities';

/** Order statuses as the shop says them, in every screen that shows an order. */
export const orderStatusLabels: Record<ServiceOrderStatus, string> = {
  received: 'Recibida',
  in_progress: 'En trabajo',
  waiting_parts: 'Esperando repuestos',
  finished: 'Terminada',
  delivered: 'Entregada',
  cancelled: 'Cancelada',
};

export const dueStatusLabels: Record<MaintenanceDueStatus, string> = {
  overdue: 'Vencido',
  due: 'Por vencer',
  upcoming: 'Al día',
};
