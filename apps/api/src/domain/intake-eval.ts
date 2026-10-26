import { z } from 'zod';

import type { Part, ServiceType } from './catalog.js';
import { resolveProposal, type AgentDraft, type IntakeProposal } from './intake-draft.js';
import {
  compareReception,
  CORRECTABLE_FIELDS,
  type ConfirmedReception,
  type CorrectableField,
} from './intake-learning.js';
import type { VehicleType } from './vehicle.js';

/**
 * The offline evaluation of the reception assistant: real receptions, anonymized, run again
 * against a prompt or model before it ships, and scored against what the person confirmed.
 * Scripts: `eval:export` writes the cases, `eval:intake` runs them (src/scripts).
 */

/** The vehicle's id inside a case: the real one never leaves the database. */
export const EVAL_VEHICLE_ID = 'vehicle';
export const EVAL_PLATE = 'AAA000';

export interface EvalCase {
  id: string;
  /** What the front desk wrote or dictated, anonymized. */
  said: string;
  vehicle: {
    make: string;
    model: string;
    year: number | null;
    type: VehicleType;
    /** No odometer: the reading the vehicle had before the visit is not kept. */
    usageUnit: string;
  };
  shop: {
    currency: string;
    instructions: string | null;
    vocabulary: string | null;
    services: { id: string; name: string }[];
    parts: { id: string; name: string; brand: string | null; sku: string | null }[];
  };
  /** What the person opened the order with, anonymized, with the vehicle as EVAL_VEHICLE_ID. */
  expected: ConfirmedReception;
}

export interface EvalResult {
  caseId: string;
  /** The fields the person would have had to change; null when the run failed. */
  corrections: CorrectableField[] | null;
  error: string | null;
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
}

export interface EvalReport {
  model: string;
  cases: number;
  failed: number;
  /** Cases the person would have opened without changing anything. */
  unchanged: number;
  /** For each field, the cases where it was wrong, most wrong first. */
  fields: { field: CorrectableField; wrong: number }[];
  tokens: { input: number; output: number; cacheRead: number };
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const PHONE = /\+?\d[\d\s-]{8,}\d/g;
const EMAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/g;

/**
 * Removes what identifies the customer from a text: the plate in any spacing, the customer's
 * name and each word of it, phone numbers and emails. It errs on removing too much.
 */
export function anonymizeText(
  text: string | null,
  identity: { plate: string | null; customerName: string }
): string | null {
  if (text === null) {
    return null;
  }
  let result = text.replace(EMAIL, '[email]').replace(PHONE, '[teléfono]');
  if (identity.plate) {
    const plate = identity.plate.replace(/[\s.-]/g, '');
    // Any spacing between the characters: "AB 123-CD" is the same plate.
    const spaced = plate.replace(/./g, (char, offset: number) =>
      offset === plate.length - 1 ? escapeRegExp(char) : `${escapeRegExp(char)}[\\s.-]?`
    );
    result = result.replace(new RegExp(spaced, 'gi'), EVAL_PLATE);
  }
  const names = [
    identity.customerName,
    ...identity.customerName.split(/\s+/).filter((word) => word.length >= 3),
  ].filter(Boolean);
  for (const name of names) {
    // \b only knows ASCII letters: "Ángel" needs Unicode boundaries.
    const word = new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(name)}(?![\\p{L}\\p{N}])`, 'giu');
    result = result.replace(word, '[cliente]');
  }
  return result;
}

/** The confirmed reception with its texts anonymized and the vehicle replaced. */
export function anonymizeReception(
  reception: ConfirmedReception,
  identity: { plate: string | null; customerName: string }
): ConfirmedReception {
  const clean = (text: string | null) => anonymizeText(text, identity);
  return {
    ...reception,
    vehicleId: EVAL_VEHICLE_ID,
    complaint: clean(reception.complaint),
    intake: {
      ...reception.intake,
      priorDamage: clean(reception.intake.priorDamage),
      belongings: clean(reception.intake.belongings),
      observations: clean(reception.intake.observations),
    },
  };
}

const EPOCH = new Date(0);

/** A case's service as the catalog row the prompt and the resolver read; only id and name matter. */
export function evalServiceType(service: { id: string; name: string }): ServiceType {
  return {
    ...service,
    description: null,
    defaultLaborPrice: 0,
    createdAt: EPOCH,
    updatedAt: EPOCH,
  };
}

/** The case's catalog as the draft resolver reads it; prices do not matter here. */
function lookupsOf(evalCase: EvalCase) {
  const serviceTypes = new Map<string, ServiceType>(
    evalCase.shop.services.map((service) => [service.id, evalServiceType(service)])
  );
  const parts = new Map<string, Part>(
    evalCase.shop.parts.map((part) => [
      part.id,
      { ...part, unitPrice: 0, createdAt: EPOCH, updatedAt: EPOCH },
    ])
  );
  return { vehicle: null, serviceTypes, parts, templates: new Map() };
}

/** What the person would have seen: the answer resolved against the case's catalog. */
export function proposalForCase(draft: AgentDraft, evalCase: EvalCase): IntakeProposal {
  const proposal = resolveProposal(draft, lookupsOf(evalCase));
  return draft.vehicle.vehicleId === EVAL_VEHICLE_ID
    ? {
        ...proposal,
        vehicle: {
          id: EVAL_VEHICLE_ID,
          make: evalCase.vehicle.make,
          model: evalCase.vehicle.model,
          plate: EVAL_PLATE,
        },
        vehicleHint: null,
      }
    : proposal;
}

/** The fields the person would have had to change in this answer. */
export function scoreCase(draft: AgentDraft, evalCase: EvalCase): CorrectableField[] {
  return compareReception(proposalForCase(draft, evalCase), evalCase.expected);
}

export function summarizeEval(model: string, results: readonly EvalResult[]): EvalReport {
  const scored = results.flatMap((result) => (result.corrections ? [result.corrections] : []));
  return {
    model,
    cases: results.length,
    failed: results.length - scored.length,
    unchanged: scored.filter((corrections) => corrections.length === 0).length,
    fields: CORRECTABLE_FIELDS.map((field) => ({
      field,
      wrong: scored.filter((corrections) => corrections.includes(field)).length,
    }))
      .filter((entry) => entry.wrong > 0)
      .sort((left, right) => right.wrong - left.wrong),
    tokens: {
      input: results.reduce((total, result) => total + result.inputTokens, 0),
      output: results.reduce((total, result) => total + result.outputTokens, 0),
      cacheRead: results.reduce((total, result) => total + result.cacheReadTokens, 0),
    },
  };
}

const MAX_PART_MATCHES = 15;
const ToolInput = z.object({ plate: z.string().optional(), query: z.string().optional() });

export interface EvalPart {
  id: string;
  name: string;
  brand: string | null;
  sku: string | null;
}

/** `search_parts` answered from a case's catalog: any word of the query found in a part. */
export function searchEvalParts(parts: readonly EvalPart[], query: string): string {
  const words = query
    .toLowerCase()
    .split(/\s+/)
    .filter((word) => word.length >= 3);
  const matches = parts.filter((part) => {
    const haystack = [part.name, part.brand, part.sku].filter(Boolean).join(' ').toLowerCase();
    return words.some((word) => haystack.includes(word));
  });
  return matches.length
    ? matches
        .slice(0, MAX_PART_MATCHES)
        .map((part) => [part.id, part.name, part.brand, part.sku].filter(Boolean).join(' | '))
        .join('\n')
    : 'No part in the catalog matches that.';
}

/**
 * The assistant's tools answered from the case instead of the database: the plate finds only
 * the case's vehicle, the history is not part of a case, and parts come from its catalog.
 */
export function runEvalTool(evalCase: EvalCase, name: string, input: unknown): string {
  const args = ToolInput.safeParse(input).data ?? {};
  switch (name) {
    case 'find_vehicle_by_plate': {
      const plate = (args.plate ?? '').replace(/[\s.-]/g, '');
      const { make, model, year } = evalCase.vehicle;
      return plate.toUpperCase().includes(EVAL_PLATE)
        ? `${EVAL_VEHICLE_ID} | ${EVAL_PLATE} | ${make} ${model}${year === null ? '' : ` ${String(year)}`} | owner [cliente] | odometer unknown`
        : 'No vehicle of this shop has a plate like that.';
    }
    case 'get_vehicle_history':
      return 'This vehicle has no visits recorded yet.';
    case 'search_parts':
      return searchEvalParts(evalCase.shop.parts, args.query ?? '');
    default:
      throw new Error(`There is no tool called ${name}.`);
  }
}
