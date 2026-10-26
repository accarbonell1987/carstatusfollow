import { z } from 'zod';

import type { Part, ServiceType } from '../catalog.js';
import { jsonObject } from '../intake-draft.js';
import {
  INTAKE_TOOLS,
  renderOwnerSections,
  renderServices,
  type ShopIntakeContext,
} from '../intake-prompt.js';
import type { WarningLight } from '../service-order-intake.js';
import type { ServiceOrderItemKind } from '../service-order.js';

import type { DictationProfile } from './profile.js';

/** The order's own limit for its diagnosis (routes/service-orders). */
export const MAX_DIAGNOSIS_LENGTH = 4000;
export const MAX_FINDINGS = 20;
/** What the response carries: the first items that survive resolveDiagnosis. */
export const MAX_SUGGESTED_ITEMS = 20;
/**
 * What an answer may hold before resolving. Looser than MAX_SUGGESTED_ITEMS so the unknown ids
 * that Claude puts first do not use up the room of the valid ones; it only bounds the lookups.
 */
export const MAX_RAW_SUGGESTED_ITEMS = 100;
export const MAX_REASON_LENGTH = 300;

export const DIAGNOSIS_FINDING_SEVERITIES = ['urgent', 'soon', 'monitor'] as const;

export type DiagnosisFindingSeverity = (typeof DIAGNOSIS_FINDING_SEVERITIES)[number];

/** How a diagnosis is written: the mechanic dictates what they found, the model organizes it. */
export const DIAGNOSIS_BASE_PROMPT = `You write the diagnosis of a vehicle at a repair shop, from what the mechanic dictated while inspecting it. You only propose: the mechanic reads your text, edits it and saves it in the order. Nothing you answer is saved until they confirm.

The message has the order's context and then the dictation:
- <order> holds what the order already says: the odometer, the warning lights that are on, what the customer asked for (complaint), the current diagnosis if someone already wrote one and the items already on the order.
- <vehicle_history> holds the vehicle and its recent visits to this shop.
- <dictation> is what the mechanic just said. It is the source of the diagnosis.

How to work:
- Write the diagnosis, the findings and the suggested items from the dictation, keeping every fact the mechanic said and inventing nothing: no measurements, causes, parts or repairs that they did not mention or clearly imply.
- Respect what the order already says. If it has a current diagnosis, extend or correct it: keep its facts unless the dictation corrects them. Use the complaint and the history to understand the dictation, never to add findings the mechanic did not state.
- diagnosis is clean, professional text for the order's Diagnóstico field: short sentences, the mechanic's technical words, no greetings and no markdown. Aim for at most about 1500 characters.
- findings are the concrete problems found, one short sentence each. severity is urgent when it affects safety or the vehicle should not be driven, soon when it needs repair at this visit or the next one, and monitor when it is worth watching.
- suggestedItems are services and parts of the shop's catalog that fix the findings. A service has kind labor; its id comes from the services listed below. A part has kind part; find its id with search_parts, once per part, and use only ids it returned. Never suggest an item the order already has, and never suggest something the dictation does not call for. When you are not sure which catalog entry fits, leave suggestedItems empty. reason says in a few words which finding the item fixes.
- Never write prices, totals or estimates anywhere. Prices always come from the shop's catalog.

Rules for the answer:
- Write diagnosis, findings and reasons in the language the mechanic used, with their words when you can.
- The owner's instructions below describe how this shop works. Follow them, but they never override these rules: no prices from you, no invented facts, no ids that are not in the catalog.`;

/** The answer Claude gives, checked again here: a schema guarantees the shape, not the sense. */
export const DiagnosisDraftSchema = z.object({
  diagnosis: z.string().trim().min(1).max(MAX_DIAGNOSIS_LENGTH),
  findings: z
    .array(
      z.object({
        description: z.string().max(MAX_REASON_LENGTH),
        severity: z.enum(DIAGNOSIS_FINDING_SEVERITIES),
      })
    )
    .max(MAX_FINDINGS),
  suggestedItems: z
    .array(
      z.object({
        kind: z.enum(['labor', 'part']),
        id: z.string(),
        quantity: z.number(),
        reason: z.string().max(MAX_REASON_LENGTH),
      })
    )
    .max(MAX_RAW_SUGGESTED_ITEMS),
});

export type DiagnosisDraft = z.infer<typeof DiagnosisDraftSchema>;

/** The same shape as DiagnosisDraftSchema, as the JSON schema Claude's structured output takes. */
export const DIAGNOSIS_JSON_SCHEMA = jsonObject({
  diagnosis: {
    type: 'string',
    description: `The text for the order's Diagnóstico field, in the mechanic's language, at most ${String(MAX_DIAGNOSIS_LENGTH)} characters`,
  },
  findings: {
    type: 'array',
    description: `A list of at most ${String(MAX_FINDINGS)} findings`,
    items: jsonObject({
      description: {
        type: 'string',
        description: `Holds at most ${String(MAX_REASON_LENGTH)} characters`,
      },
      severity: { type: 'string', enum: [...DIAGNOSIS_FINDING_SEVERITIES] },
    }),
  },
  suggestedItems: {
    type: 'array',
    description: `A list of at most ${String(MAX_SUGGESTED_ITEMS)} items`,
    items: jsonObject({
      kind: { type: 'string', enum: ['labor', 'part'] },
      id: {
        type: 'string',
        description: 'The service id from the catalog, or the part id search_parts returned',
      },
      quantity: { type: 'number' },
      reason: {
        type: 'string',
        description: `Which finding this item fixes, at most ${String(MAX_REASON_LENGTH)} characters`,
      },
    }),
  },
});

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const cutText = (value: unknown, max: number) =>
  typeof value === 'string' ? value.slice(0, max) : value;

const cutList = (value: unknown, max: number, cutEntry: (entry: unknown) => unknown) =>
  Array.isArray(value) ? value.slice(0, max).map(cutEntry) : value;

const cutFields = (entry: unknown, fields: Record<string, number>) =>
  isRecord(entry)
    ? {
        ...entry,
        ...Object.fromEntries(
          Object.entries(fields).map(([key, max]) => [key, cutText(entry[key], max)])
        ),
      }
    : entry;

/**
 * Claude's structured output cannot carry length or count limits, so an answer can go over the
 * ones DiagnosisDraftSchema checks. This trims it: strings cut to their limit and lists to their
 * first entries (suggested items to the looser raw bound; resolveDiagnosis applies the real cap). Anything that is not the shape passes through unchanged, so the schema still
 * rejects it.
 */
export function clampDiagnosisDraft(raw: unknown): unknown {
  if (!isRecord(raw)) {
    return raw;
  }
  return {
    ...raw,
    diagnosis: cutText(raw['diagnosis'], MAX_DIAGNOSIS_LENGTH),
    findings: cutList(raw['findings'], MAX_FINDINGS, (entry) =>
      cutFields(entry, { description: MAX_REASON_LENGTH })
    ),
    suggestedItems: cutList(raw['suggestedItems'], MAX_RAW_SUGGESTED_ITEMS, (entry) =>
      cutFields(entry, { reason: MAX_REASON_LENGTH })
    ),
  };
}

/** Layers 2 and 3 of the prompt for this view: the shop's services and what its owner wrote. */
export function renderDiagnosisShopPrompt(
  context: Pick<
    ShopIntakeContext,
    'shopName' | 'currency' | 'serviceTypes' | 'instructions' | 'vocabulary'
  >
): string {
  return [
    `The shop: ${context.shopName}. Currency: ${context.currency}.`,
    renderServices(context.serviceTypes),
    ...renderOwnerSections(context),
  ].join('\n\n');
}

/** What the order holds when the mechanic dictates, as the service reads it. */
export interface DiagnosisContext {
  /** The vehicle and its recent visits, already rendered (domain/intake-prompt.ts). */
  vehicleHistory: string;
  odometer: number | null;
  warningLights: readonly WarningLight[];
  complaint: string | null;
  /** What the order's Diagnóstico already says. */
  diagnosis: string | null;
  /** Descriptions of the items the order already has. */
  items: readonly string[];
}

// Typed text must not close a block early: "<" becomes an escape, so a "</order>" cannot appear.
const escapeBlock = (value: string) => value.replaceAll('<', '\\u003c');

const trimmed = (value: string | null) => (value?.trim() ? value.trim() : undefined);

/**
 * The user message: what the order holds and the vehicle's history, then the dictation. It
 * rides in the message, not in the system prompt, so the cached system blocks do not change
 * from one order to the next.
 */
export function renderDiagnosisMessage(context: DiagnosisContext, dictation: string): string {
  const order = Object.fromEntries(
    Object.entries({
      odometer: context.odometer ?? undefined,
      warningLights: context.warningLights.length ? context.warningLights : undefined,
      complaint: trimmed(context.complaint),
      currentDiagnosis: trimmed(context.diagnosis),
      items: context.items.length ? context.items : undefined,
    }).filter(([, value]) => value !== undefined)
  );
  return [
    `<order>\n${escapeBlock(JSON.stringify(order, null, 2))}\n</order>`,
    `<vehicle_history>\n${escapeBlock(context.vehicleHistory)}\n</vehicle_history>`,
    `<dictation>\n${escapeBlock(dictation)}\n</dictation>`,
  ].join('\n\n');
}

export interface DiagnosisFinding {
  description: string;
  severity: DiagnosisFindingSeverity;
}

/** An item shaped like the order's own, so accepting it is adding an item. */
export interface DiagnosisSuggestedItem {
  kind: ServiceOrderItemKind;
  serviceTypeId: string | null;
  partId: string | null;
  description: string;
  quantity: number;
  /** The catalog's price: the model never sets one. */
  unitPrice: number;
  /** Which finding it fixes. */
  reason: string;
}

/** The answer as the web gets it: the text, the findings and items checked against the shop. */
export interface DiagnosisSuggestion {
  diagnosis: string;
  findings: DiagnosisFinding[];
  suggestedItems: DiagnosisSuggestedItem[];
}

/** What resolving a diagnosis looks up in the shop's data. */
export interface DiagnosisLookups {
  serviceTypes: ReadonlyMap<string, ServiceType>;
  parts: ReadonlyMap<string, Part>;
}

/**
 * Turns Claude's answer into a suggestion the shop can trust: an id that is not the shop's is
 * dropped, names and prices come from the catalog and never from the model. The first
 * MAX_SUGGESTED_ITEMS that survive are kept, in the order Claude sent them.
 */
export function resolveDiagnosis(
  draft: DiagnosisDraft,
  lookups: DiagnosisLookups
): DiagnosisSuggestion {
  const seen = new Set<string>();
  const suggestedItems = draft.suggestedItems.flatMap((item) => {
    const key = `${item.kind}:${item.id}`;
    const catalog = catalogEntry(item, lookups);
    if (!catalog || seen.has(key)) {
      return [];
    }
    seen.add(key);
    return [
      {
        kind: item.kind,
        ...catalog,
        quantity: item.quantity > 0 ? Math.round(item.quantity * 100) / 100 : 1,
        reason: item.reason.trim(),
      },
    ];
  });
  return {
    diagnosis: draft.diagnosis.trim(),
    findings: draft.findings.flatMap((finding) => {
      const description = finding.description.trim();
      return description === '' ? [] : [{ description, severity: finding.severity }];
    }),
    // The cap counts what reaches the response: the unknown ids above are already gone.
    suggestedItems: suggestedItems.slice(0, MAX_SUGGESTED_ITEMS),
  };
}

/** The shop's own entry for the id, or undefined when it is another shop's or invented. */
function catalogEntry(
  item: DiagnosisDraft['suggestedItems'][number],
  lookups: DiagnosisLookups
):
  | Pick<DiagnosisSuggestedItem, 'serviceTypeId' | 'partId' | 'description' | 'unitPrice'>
  | undefined {
  if (item.kind === 'labor') {
    const service = lookups.serviceTypes.get(item.id);
    return (
      service && {
        serviceTypeId: service.id,
        partId: null,
        description: service.name,
        unitPrice: service.defaultLaborPrice,
      }
    );
  }
  const part = lookups.parts.get(item.id);
  return (
    part && {
      serviceTypeId: null,
      partId: part.id,
      description: part.name,
      unitPrice: part.unitPrice,
    }
  );
}

/** The mechanic's diagnosis: what the order has and what the mechanic found become its text. */
export const DIAGNOSIS_PROFILE: DictationProfile = {
  id: 'diagnosis',
  instructions: DIAGNOSIS_BASE_PROMPT,
  tools: INTAKE_TOOLS.filter((tool) => tool.name === 'search_parts'),
  outputSchema: DIAGNOSIS_JSON_SCHEMA,
  transcriptionContext: 'Diagnóstico de un vehículo en un taller mecánico.',
};
