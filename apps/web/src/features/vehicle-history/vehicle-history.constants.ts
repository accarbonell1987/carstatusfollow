import type { LastVisitWindow, TimelineKind, TimelinePeriod } from './vehicle-history.types';

export const PAGE_SIZE = 20;

/** Waits for the person to stop typing before searching. */
export const SEARCH_DELAY_MS = 300;

export const lastVisitLabels: Record<LastVisitWindow, string> = {
  any: 'Cualquier fecha',
  '30': 'Último mes',
  '90': 'Últimos 3 meses',
  '365': 'Último año',
};

export const timelineKindLabels: Record<TimelineKind, string> = {
  all: 'Todo',
  orders: 'Órdenes',
  repairs: 'Reparaciones',
};

export const timelinePeriodLabels: Record<TimelinePeriod, string> = {
  all: 'Siempre',
  '365': 'Último año',
  '730': 'Últimos 2 años',
};
