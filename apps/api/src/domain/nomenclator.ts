/**
 * The system's states as nomenclators: each group (orders, repairs, stages, appointments,
 * maintenance dues) has a 3-letter code, and each state a 3-letter value and a short
 * uppercase text, which is what the screens show on a status badge. `code` is the state as
 * the rest of the API names it.
 */
export interface NomenclatorEntry {
  group: string;
  value: string;
  code: string;
  text: string;
  position: number;
}

export interface NomenclatorGroup {
  group: string;
  entries: Omit<NomenclatorEntry, 'group' | 'position'>[];
}

const group = (
  code: string,
  entries: [state: string, value: string, text: string][]
): NomenclatorEntry[] =>
  entries.map(([state, value, text], position) => ({
    group: code,
    value,
    code: state,
    text,
    position,
  }));

/** The rows the API adds at start when missing; a text edited in the table stays. */
export const DEFAULT_NOMENCLATORS: readonly NomenclatorEntry[] = [
  ...group('ORD', [
    ['received', 'REC', 'RECIBIDA'],
    ['in_progress', 'TRA', 'EN TRABAJO'],
    ['waiting_parts', 'REP', 'REPUESTOS'],
    ['finished', 'TER', 'TERMINADA'],
    ['delivered', 'ENT', 'ENTREGADA'],
    ['cancelled', 'CAN', 'CANCELADA'],
  ]),
  ...group('RPR', [
    ['active', 'CUR', 'EN CURSO'],
    ['on_hold', 'PAU', 'PAUSADA'],
    ['finished', 'TER', 'TERMINADA'],
    ['cancelled', 'CAN', 'CANCELADA'],
  ]),
  ...group('ETA', [
    ['pending', 'PEN', 'PENDIENTE'],
    ['in_progress', 'CUR', 'EN CURSO'],
    ['waiting_parts', 'REP', 'REPUESTOS'],
    ['done', 'HEC', 'HECHA'],
    ['skipped', 'SAL', 'SALTEADA'],
  ]),
  ...group('TUR', [
    ['requested', 'SOL', 'PEDIDO'],
    ['confirmed', 'CON', 'CONFIRMADO'],
    ['declined', 'REC', 'RECHAZADO'],
    ['cancelled', 'CAN', 'CANCELADO'],
  ]),
  ...group('VEN', [
    ['overdue', 'VEN', 'VENCIDO'],
    ['due', 'PRO', 'PRÓXIMO'],
    ['upcoming', 'DIA', 'AL DÍA'],
  ]),
];

/** The defaults the table lacks, by group and code, so a repeated start adds nothing. */
export function missingNomenclators(
  existing: readonly Pick<NomenclatorEntry, 'group' | 'code'>[],
  defaults: readonly NomenclatorEntry[] = DEFAULT_NOMENCLATORS
): NomenclatorEntry[] {
  const known = new Set(existing.map((entry) => `${entry.group}/${entry.code}`));
  return defaults.filter((entry) => !known.has(`${entry.group}/${entry.code}`));
}

/** Rows grouped as the screens read them, each group and its entries in order. */
export function groupNomenclators(rows: readonly NomenclatorEntry[]): NomenclatorGroup[] {
  const groups = new Map<string, NomenclatorEntry[]>();
  [...rows]
    .sort((first, second) => first.position - second.position)
    .forEach((row) => {
      groups.set(row.group, [...(groups.get(row.group) ?? []), row]);
    });
  return [...groups.entries()]
    .sort(([first], [second]) => first.localeCompare(second))
    .map(([code, entries]) => ({
      group: code,
      entries: entries.map(({ value, code: state, text }) => ({ value, code: state, text })),
    }));
}
