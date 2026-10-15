import type { AppointmentSlot, AppointmentStatus, AppointmentView } from '@/types/entities';

export const APPOINTMENTS_PAGE_SIZE = 20;

export const appointmentViews: { view: AppointmentView; label: string; emptyMessage: string }[] = [
  {
    view: 'pending',
    label: 'Por responder',
    emptyMessage: 'No hay pedidos de turno esperando respuesta.',
  },
  {
    view: 'upcoming',
    label: 'Confirmados',
    emptyMessage: 'No hay turnos confirmados de hoy en adelante.',
  },
  { view: 'past', label: 'Anteriores', emptyMessage: 'Todavía no hay turnos anteriores.' },
];

export const appointmentStatusLabels: Record<AppointmentStatus, string> = {
  requested: 'Por responder',
  confirmed: 'Confirmado',
  declined: 'Rechazado',
  cancelled: 'Cancelado por el cliente',
};

export const appointmentSlotLabels: Record<AppointmentSlot, string> = {
  morning: 'mañana',
  afternoon: 'tarde',
};

/** Where the time field starts when confirming, by the part of the day the customer asked for. */
export const defaultSlotTimes: Record<AppointmentSlot, string> = {
  morning: '09:00',
  afternoon: '14:00',
};
