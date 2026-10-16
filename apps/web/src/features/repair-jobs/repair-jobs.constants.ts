import type { RepairJobStatus } from './repair-jobs.types';

export const PAGE_SIZE = 24;

/** What the list shows first: repairs still in the shop. */
export const OPEN_FILTER = 'open';
export const ALL_FILTER = 'all';

export type RepairStatusFilter = RepairJobStatus | typeof OPEN_FILTER | typeof ALL_FILTER;

export const statusFilterOptions: { value: RepairStatusFilter; label: string }[] = [
  { value: OPEN_FILTER, label: 'En el taller' },
  { value: 'active', label: 'En curso' },
  { value: 'on_hold', label: 'Pausadas' },
  { value: 'finished', label: 'Terminadas' },
  { value: 'cancelled', label: 'Canceladas' },
  { value: ALL_FILTER, label: 'Todas' },
];

/** The stages a new repair starts with when the shop does not type its own. */
export const DEFAULT_STAGE_TITLES = ['Diagnóstico y presupuesto', 'Reparación', 'Prueba y entrega'];
