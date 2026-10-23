import type {
  HistorySort,
  LastVisitWindow,
  TimelineKind,
  TimelinePeriod,
} from './vehicle-history.types';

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
  all: 'Todo el tiempo',
  '365': 'Último año',
  '730': 'Últimos 2 años',
};

export const historySortLabels: Record<HistorySort, string> = {
  date: 'Fecha',
  km: 'Kilometraje',
  kind: 'Tipo',
};

/** The km ruler and the "por kilometraje" groups step by this much. */
export const KM_STEP = 10_000;
