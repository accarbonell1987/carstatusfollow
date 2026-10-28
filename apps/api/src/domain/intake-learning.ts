import {
  sumTokens,
  taskUsage,
  totalsByModel,
  type TaskModelUsage,
  type TokenTotals,
} from './assistant-usage.js';
import type { InferableField, IntakeProposal } from './intake-draft.js';
import type { FuelLevel, WarningLight } from './service-order-intake.js';
import type { ServiceOrderItemKind } from './service-order.js';
import { combineDictation } from './transcription.js';

/**
 * What the shop's assistant learns from its own receptions: each draft compared with the order
 * the person opened from it. The corrections feed the owner's usage panel, and the last
 * confirmed receptions go into the prompt as the shop's own examples (layer 4).
 */

/**
 * Items added this long after opening the order still count as the reception: the web adds the
 * chosen items right after it opens the order. Later ones are the job, not a correction.
 */
export const RECEPTION_WINDOW_MS = 15 * 60 * 1000;

/** Enough to show the shop's habits; more makes every reception dearer. */
export const MAX_LEARNED_EXAMPLES = 5;
const MAX_EXAMPLE_TEXT = 600;

/** The fields the panel counts, in the order the web lists them. */
export const CORRECTABLE_FIELDS = [
  'vehicle',
  'odometer',
  'complaint',
  'items',
  'fuelLevel',
  'warningLights',
  'priorDamage',
  'belongings',
  'observations',
] as const satisfies readonly InferableField[];

export type CorrectableField = (typeof CORRECTABLE_FIELDS)[number];

export interface ReceptionItem {
  kind: ServiceOrderItemKind;
  serviceTypeId: string | null;
  partId: string | null;
  description: string;
  quantity: number;
}

/** The order as the person opened it from a draft, without prices. */
export interface ConfirmedReception {
  vehicleId: string;
  odometer: number | null;
  complaint: string | null;
  intake: {
    fuelLevel: FuelLevel | null;
    priorDamage: string | null;
    belongings: string | null;
    warningLights: WarningLight[];
    observations: string | null;
  };
  items: ReceptionItem[];
}

/** A used draft next to what the person confirmed. */
export interface LearnedReception {
  text: string;
  transcript: string | null;
  photoCount: number;
  proposal: IntakeProposal;
  confirmed: ConfirmedReception;
  corrections: CorrectableField[];
}

const normalized = (value: string | null): string =>
  (value ?? '').trim().replace(/\s+/g, ' ').toLowerCase();

const itemKey = (item: ReceptionItem): string =>
  [
    item.kind,
    item.serviceTypeId ?? item.partId ?? normalized(item.description),
    String(item.quantity),
  ].join('|');

const sameList = (left: readonly string[], right: readonly string[]): boolean => {
  const sortedLeft = [...left].sort();
  const sortedRight = [...right].sort();
  return (
    sortedLeft.length === sortedRight.length &&
    sortedLeft.every((value, index) => value === sortedRight[index])
  );
};

/**
 * The fields the person changed before opening the order. Filling what the assistant left
 * empty counts too: it is what the assistant should have said. Texts compare without case or
 * spacing, items by catalog reference (or name) and quantity, in any order.
 */
export function compareReception(
  proposal: IntakeProposal,
  confirmed: ConfirmedReception
): CorrectableField[] {
  const changed: Record<CorrectableField, boolean> = {
    vehicle: proposal.vehicle !== null && proposal.vehicle.id !== confirmed.vehicleId,
    odometer: proposal.odometer !== confirmed.odometer,
    complaint: normalized(proposal.complaint) !== normalized(confirmed.complaint),
    items: !sameList(proposal.items.map(itemKey), confirmed.items.map(itemKey)),
    fuelLevel: proposal.intake.fuelLevel !== confirmed.intake.fuelLevel,
    warningLights: !sameList(proposal.intake.warningLights, confirmed.intake.warningLights),
    priorDamage:
      normalized(proposal.intake.priorDamage) !== normalized(confirmed.intake.priorDamage),
    belongings: normalized(proposal.intake.belongings) !== normalized(confirmed.intake.belongings),
    observations:
      normalized(proposal.intake.observations) !== normalized(confirmed.intake.observations),
  };
  return CORRECTABLE_FIELDS.filter((field) => changed[field]);
}

function describeItems(items: readonly ReceptionItem[]): string {
  if (items.length === 0) {
    return 'none';
  }
  return items
    .map((item) => {
      const id = item.serviceTypeId ?? item.partId;
      return `${item.description} x${String(item.quantity)}${id ? ` [${id}]` : ' [not in catalog]'}`;
    })
    .join('; ');
}

function describeReception(reception: {
  complaint: string | null;
  odometer: number | null;
  intake: ConfirmedReception['intake'];
  items: readonly ReceptionItem[];
}): string {
  const { intake } = reception;
  return [
    `complaint: ${reception.complaint ?? '(none)'}`,
    `odometer: ${reception.odometer === null ? '(none)' : String(reception.odometer)}`,
    `items: ${describeItems(reception.items)}`,
    intake.fuelLevel ? `fuel: ${intake.fuelLevel}` : null,
    intake.warningLights.length ? `warning lights: ${intake.warningLights.join(', ')}` : null,
    intake.priorDamage ? `prior damage: ${intake.priorDamage}` : null,
    intake.belongings ? `belongings: ${intake.belongings}` : null,
    intake.observations ? `observations: ${intake.observations}` : null,
  ]
    .filter(Boolean)
    .join('\n');
}

function shorten(text: string): string {
  return text.length > MAX_EXAMPLE_TEXT ? `${text.slice(0, MAX_EXAMPLE_TEXT)}…` : text;
}

/**
 * Layer 4 of the prompt: the shop's last confirmed receptions, oldest first, each with what
 * was said, what the assistant proposed and what the person kept. Null when there are none.
 */
export function renderLearnedExamples(receptions: readonly LearnedReception[]): string | null {
  if (receptions.length === 0) {
    return null;
  }
  const examples = [...receptions].reverse().map((reception) => {
    const said = shorten(combineDictation(reception.transcript, reception.text)) || '(nothing)';
    const photos = reception.photoCount > 0 ? ` (with ${String(reception.photoCount)} photos)` : '';
    return [
      '<reception>',
      `The front desk said${photos}:\n${said}`,
      `You proposed:\n${describeReception(reception.proposal)}`,
      `They changed: ${reception.corrections.length ? reception.corrections.join(', ') : 'nothing'}`,
      `They opened the order with:\n${describeReception(reception.confirmed)}`,
      '</reception>',
    ].join('\n');
  });
  return [
    '<confirmed_receptions>',
    "This shop's latest receptions with you, and what the person kept after reviewing your draft. Learn the shop's habits from them: how they word the complaint, which catalog items they choose for each kind of job, what they always note. Every reception is a different vehicle: never carry over a plate, odometer, damage or belongings from these.",
    ...examples,
    '</confirmed_receptions>',
  ].join('\n');
}

/** What the owner's panel shows about the assistant over a period. */
export interface AssistantUsage {
  since: Date;
  drafts: number;
  /** Drafts the person opened an order from. */
  opened: number;
  withVoice: number;
  withPhotos: number;
  /** Opened drafts already compared with their order. */
  reviewed: number;
  /** Reviewed drafts the person opened without changing anything. */
  unchanged: number;
  /** How many reviewed drafts had each field changed, most changed first. */
  corrections: { field: CorrectableField; count: number }[];
  /** Median time from asking the assistant to opening the order, in seconds. */
  medianSecondsToOrder: number | null;
  /** Every task's calls, one entry per task and model. */
  byTask: TaskModelUsage[];
  /** All of them added up. */
  tokens: TokenTotals;
}

/** A draft as the panel counts it. */
export interface DraftUsageRow {
  createdAt: Date;
  usedAt: Date | null;
  hasVoice: boolean;
  photoCount: number;
  settled: boolean;
  corrections: readonly string[];
  model: string;
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
}

export function summarizeUsage(rows: readonly DraftUsageRow[], since: Date): AssistantUsage {
  const byTask = taskUsage('reception', totalsByModel(rows));
  const opened = rows.filter((row) => row.usedAt !== null);
  const reviewed = opened.filter((row) => row.settled);
  const corrections = CORRECTABLE_FIELDS.map((field) => ({
    field,
    count: reviewed.filter((row) => row.corrections.includes(field)).length,
  }))
    .filter((entry) => entry.count > 0)
    .sort((left, right) => right.count - left.count);
  const seconds = opened
    .map((row) => ((row.usedAt?.getTime() ?? 0) - row.createdAt.getTime()) / 1000)
    .filter((value) => value >= 0)
    .sort((left, right) => left - right);
  return {
    since,
    drafts: rows.length,
    opened: opened.length,
    withVoice: rows.filter((row) => row.hasVoice).length,
    withPhotos: rows.filter((row) => row.photoCount > 0).length,
    reviewed: reviewed.length,
    unchanged: reviewed.filter((row) => row.corrections.length === 0).length,
    corrections,
    medianSecondsToOrder: median(seconds),
    byTask,
    tokens: sumTokens(byTask),
  };
}

function median(sorted: readonly number[]): number | null {
  if (sorted.length === 0) {
    return null;
  }
  const middle = Math.floor(sorted.length / 2);
  const value =
    sorted.length % 2 === 0
      ? ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2
      : (sorted[middle] ?? 0);
  return Math.round(value);
}
