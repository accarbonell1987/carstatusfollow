/**
 * What each state means, as a colour family. Shared by the shop screens and the portal so a
 * customer and the shop see the same colour for the same state.
 */
export type StatusTone = 'neutral' | 'info' | 'warning' | 'success' | 'danger' | 'muted';

export const orderStatusTones: Record<
  'received' | 'in_progress' | 'waiting_parts' | 'finished' | 'delivered' | 'cancelled',
  StatusTone
> = {
  received: 'neutral',
  in_progress: 'info',
  waiting_parts: 'warning',
  finished: 'success',
  delivered: 'muted',
  cancelled: 'danger',
};

export const appointmentStatusTones: Record<
  'requested' | 'confirmed' | 'declined' | 'cancelled',
  StatusTone
> = {
  requested: 'warning',
  confirmed: 'success',
  declined: 'danger',
  cancelled: 'muted',
};

export const dueStatusTones: Record<'overdue' | 'due' | 'upcoming', StatusTone> = {
  overdue: 'danger',
  due: 'warning',
  upcoming: 'info',
};

export const repairStatusTones: Record<
  'active' | 'on_hold' | 'finished' | 'cancelled',
  StatusTone
> = {
  active: 'info',
  on_hold: 'warning',
  finished: 'success',
  cancelled: 'danger',
};
