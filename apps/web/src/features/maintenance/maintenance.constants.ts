import type { MaintenanceDueStatus, MaintenanceDueView, RuleFormData } from './maintenance.types';

export const DUE_PAGE_SIZE = 20;

/** Rules pick from the catalog; a shop with more services than this is far off. */
export const SERVICE_TYPE_OPTIONS_LIMIT = 100;

export const dueViews: { view: MaintenanceDueView; label: string; emptyMessage: string }[] = [
  {
    view: 'attention',
    label: 'Llamar hoy',
    emptyMessage: 'No hay services vencidos ni por vencer. Nadie para llamar hoy.',
  },
  {
    view: 'upcoming',
    label: 'Próximos',
    emptyMessage: 'Todavía no hay services programados. Aparecen al terminar una orden.',
  },
  { view: 'snoozed', label: 'Pospuestos', emptyMessage: 'No hay recordatorios pospuestos.' },
];

export const dueStatusLabels: Record<MaintenanceDueStatus, string> = {
  overdue: 'Vencido',
  due: 'Por vencer',
  upcoming: 'Al día',
};

/** Quick picks for postponing; "Elegir fecha" opens a date field for anything else. */
export const snoozeOptions = [
  { label: 'Una semana', days: 7 },
  { label: 'Dos semanas', days: 14 },
  { label: 'Un mes', days: 30 },
] as const;

export const EMPTY_RULE_FORM: RuleFormData = {
  serviceTypeId: '',
  vehicleType: 'all',
  everyDistance: '',
  everyMonths: '',
  active: true,
};
