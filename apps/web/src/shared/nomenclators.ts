import type {
  AppointmentStatus,
  MaintenanceDueStatus,
  NomenclatorGroup,
  RepairJobStatus,
  RepairStageState,
  ServiceOrderStatus,
} from '@/types/entities';

/**
 * The system's states as nomenclators: a 3-letter group and, per state, a 3-letter value and a
 * short uppercase text, which is what the status badges show. The table lives in the API
 * (`GET /nomenclators`); this copy of its defaults draws the badges until it answers, or if it
 * cannot. Longer wording (filters, sentences) stays in each feature's labels.
 */
export interface NomenclatorCodes {
  ORD: ServiceOrderStatus;
  RPR: RepairJobStatus;
  ETA: RepairStageState;
  TUR: AppointmentStatus;
  VEN: MaintenanceDueStatus;
}

export type NomenclatorGroupCode = keyof NomenclatorCodes;

export type NomenclatorTexts = {
  [Group in NomenclatorGroupCode]: Record<NomenclatorCodes[Group], string>;
};

export const DEFAULT_NOMENCLATOR_TEXTS: NomenclatorTexts = {
  ORD: {
    received: 'RECIBIDA',
    in_progress: 'EN TRABAJO',
    waiting_parts: 'REPUESTOS',
    finished: 'TERMINADA',
    delivered: 'ENTREGADA',
    cancelled: 'CANCELADA',
  },
  RPR: { active: 'EN CURSO', on_hold: 'PAUSADA', finished: 'TERMINADA', cancelled: 'CANCELADA' },
  ETA: {
    pending: 'PENDIENTE',
    in_progress: 'EN CURSO',
    waiting_parts: 'REPUESTOS',
    done: 'HECHA',
    skipped: 'SALTEADA',
  },
  TUR: {
    requested: 'PEDIDO',
    confirmed: 'CONFIRMADO',
    declined: 'RECHAZADO',
    cancelled: 'CANCELADO',
  },
  VEN: { overdue: 'VENCIDO', due: 'PRÓXIMO', upcoming: 'AL DÍA' },
};

const isGroupCode = (group: string): group is NomenclatorGroupCode =>
  Object.hasOwn(DEFAULT_NOMENCLATOR_TEXTS, group);

/**
 * The table's texts over the defaults. A group or state the screens do not know is left out,
 * and one the table lacks keeps its default.
 */
export function applyNomenclators(
  defaults: NomenclatorTexts,
  groups: readonly NomenclatorGroup[]
): NomenclatorTexts {
  const texts = structuredClone(defaults);
  groups.forEach(({ group, entries }) => {
    if (!isGroupCode(group)) {
      return;
    }
    const known: Record<string, string> = texts[group];
    entries.forEach(({ code, text }) => {
      if (Object.hasOwn(known, code)) {
        known[code] = text;
      }
    });
  });
  return texts;
}
