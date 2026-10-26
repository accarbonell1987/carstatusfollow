import { z } from 'zod';

import type { DiagnosisContext, DiagnosisDraft } from './dictation-profiles/index.js';
import { searchEvalParts } from './intake-eval.js';
import { WARNING_LIGHTS } from './service-order-intake.js';

/**
 * The offline evaluation of the diagnosis dictation: hand-written cases (a shop's catalog, an
 * order, what the mechanic said) run again against a prompt or model before it ships, and scored
 * against what a good answer must keep, must not invent and may suggest. Unlike the reception's,
 * the cases hold no real data, so they live in the repository (`evals/diagnosis-cases.jsonl`).
 * Script: `eval:diagnosis` (src/scripts).
 */

/** A fact is a word or phrase; an array lists wordings of the same fact, any of which counts. */
const FactSchema = z.union([z.string().min(1), z.array(z.string().min(1)).min(1)]);

type Fact = z.infer<typeof FactSchema>;

const CatalogEntry = z.object({ id: z.string().min(1), name: z.string().min(1) });

const idsOf = (entries: readonly { id: string }[]) => entries.map((entry) => entry.id);

export const DiagnosisEvalCaseSchema = z
  .object({
    id: z.string().min(1),
    /** What the case is there to check, for whoever reads the report. */
    checks: z.string().min(1),
    shop: z.object({
      currency: z.string(),
      instructions: z.string().nullable(),
      vocabulary: z.string().nullable(),
      services: z.array(CatalogEntry),
      parts: z.array(
        CatalogEntry.extend({ brand: z.string().nullable(), sku: z.string().nullable() })
      ),
    }),
    /** What the order holds when the mechanic dictates, as the service reads it. */
    order: z.object({
      odometer: z.number().nullable(),
      warningLights: z.array(z.enum(WARNING_LIGHTS)),
      complaint: z.string().nullable(),
      /** What the Diagnóstico field already says. */
      diagnosis: z.string().nullable(),
      /** Descriptions of the items the order already has. */
      items: z.array(z.string()),
      /** The vehicle and its recent visits, written the way the prompt renders them. */
      history: z.string(),
    }),
    /** What the mechanic dictated. */
    said: z.string().min(1),
    expected: z.object({
      /** Facts the diagnosis text must keep. */
      mustMention: z.array(FactSchema).min(1),
      /** Facts the answer (diagnosis or findings) must not have: invented causes, parts, repairs. */
      mustNotMention: z.array(FactSchema),
      findings: z.object({
        min: z.number().int().min(0),
        /** Facts that must be in a finding marked `urgent`. */
        urgent: z.array(FactSchema).optional(),
      }),
      /** Catalog ids the answer should suggest. */
      items: z.array(z.string()),
      /** Catalog ids the answer must not suggest. */
      forbiddenItems: z.array(z.string()),
    }),
  })
  .superRefine((value, context) => {
    const catalog = [...idsOf(value.shop.services), ...idsOf(value.shop.parts)];
    const { items, forbiddenItems } = value.expected;
    const problems = [
      ...(new Set(catalog).size === catalog.length ? [] : ['The catalog repeats an id']),
      ...[...items, ...forbiddenItems]
        .filter((id) => !catalog.includes(id))
        .map((id) => `${id} is not in the case's catalog`),
      ...items.filter((id) => forbiddenItems.includes(id)).map((id) => `${id} is both`),
    ];
    problems.forEach((message) => {
      context.addIssue({ code: 'custom', message });
    });
  });

export type DiagnosisEvalCase = z.infer<typeof DiagnosisEvalCaseSchema>;

export interface DiagnosisScore {
  /** Facts of `mustMention` the diagnosis text kept, and how many there were. */
  factsKept: number;
  factsTotal: number;
  missingFacts: string[];
  /** Facts of `mustNotMention` that showed up anyway. */
  inventedFacts: string[];
  /** Enough findings, and the urgent ones marked urgent. */
  findingsOk: boolean;
  /** Of what was suggested, the share that was expected; null when nothing was suggested. */
  itemPrecision: number | null;
  /** Of what was expected, the share that was suggested; null when nothing was expected. */
  itemRecall: number | null;
  forbiddenItems: string[];
  /** Suggested ids that are not in the catalog for their kind: the shop would drop them. */
  unknownIds: string[];
  passed: boolean;
}

export interface DiagnosisEvalResult {
  caseId: string;
  /** Null when the run failed. */
  score: DiagnosisScore | null;
  error: string | null;
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
}

export interface DiagnosisEvalReport {
  model: string;
  cases: number;
  failed: number;
  passed: number;
  facts: { kept: number; total: number };
  /** Cases that invented at least one fact. */
  inventedCases: number;
  /** Cases whose findings were enough. */
  findingsOk: number;
  /** Cases that suggested a forbidden item. */
  forbiddenCases: number;
  unknownIds: number;
  /** Averages over the cases that had something to measure; null when none did. */
  itemPrecision: number | null;
  itemRecall: number | null;
  tokens: { input: number; output: number; cacheRead: number };
}

/** Lowercase, no accents, one space between words: how the facts and the text are compared. */
const normalize = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();

const wordings = (fact: Fact) => (typeof fact === 'string' ? [fact] : fact);

const label = (fact: Fact) => wordings(fact).join(' | ');

/** Whether the text says the fact, in any of its wordings (a plain substring, so "retén" finds "retenes"). */
function mentions(text: string, fact: Fact): boolean {
  const haystack = normalize(text);
  return wordings(fact).some((wording) => haystack.includes(normalize(wording)));
}

const average = (values: readonly number[]) =>
  values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;

/**
 * Scores the answer as the model gave it, before the shop resolves it: the resolver drops ids
 * that are not the shop's, so only the raw answer shows whether the model made one up.
 * Extra items that are not forbidden lower the precision but fail a case only when the case
 * expects no items at all.
 */
export function scoreDiagnosisCase(
  draft: DiagnosisDraft,
  evalCase: DiagnosisEvalCase
): DiagnosisScore {
  const { expected } = evalCase;
  const missing = expected.mustMention.filter((fact) => !mentions(draft.diagnosis, fact));
  const answerText = [draft.diagnosis, ...draft.findings.map((finding) => finding.description)];
  const invented = expected.mustNotMention.filter((fact) =>
    answerText.some((text) => mentions(text, fact))
  );
  const urgentFindings = draft.findings.filter((finding) => finding.severity === 'urgent');
  const findingsOk =
    draft.findings.length >= expected.findings.min &&
    (expected.findings.urgent ?? []).every((fact) =>
      urgentFindings.some((finding) => mentions(finding.description, fact))
    );

  const services = new Set(idsOf(evalCase.shop.services));
  const parts = new Set(idsOf(evalCase.shop.parts));
  const known = (item: DiagnosisDraft['suggestedItems'][number]) =>
    (item.kind === 'labor' ? services : parts).has(item.id);
  const suggested = [...new Set(draft.suggestedItems.map((item) => item.id))];
  const valid = new Set(draft.suggestedItems.filter(known).map((item) => item.id));
  const hits = expected.items.filter((id) => valid.has(id));
  const unknownIds = [
    ...new Set(draft.suggestedItems.filter((item) => !known(item)).map((item) => item.id)),
  ];
  const forbiddenItems = suggested.filter((id) => expected.forbiddenItems.includes(id));
  const itemRecall = expected.items.length ? hits.length / expected.items.length : null;
  const itemPrecision = suggested.length
    ? suggested.filter((id) => valid.has(id) && expected.items.includes(id)).length /
      suggested.length
    : null;

  return {
    factsKept: expected.mustMention.length - missing.length,
    factsTotal: expected.mustMention.length,
    missingFacts: missing.map(label),
    inventedFacts: invented.map(label),
    findingsOk,
    itemPrecision,
    itemRecall,
    forbiddenItems,
    unknownIds,
    passed:
      missing.length === 0 &&
      invented.length === 0 &&
      findingsOk &&
      forbiddenItems.length === 0 &&
      unknownIds.length === 0 &&
      (itemRecall === null || itemRecall === 1) &&
      (expected.items.length > 0 || suggested.length === 0),
  };
}

export function summarizeDiagnosisEval(
  model: string,
  results: readonly DiagnosisEvalResult[]
): DiagnosisEvalReport {
  const scores = results.flatMap((result) => (result.score ? [result.score] : []));
  const defined = (values: readonly (number | null)[]) =>
    values.filter((value): value is number => value !== null);
  return {
    model,
    cases: results.length,
    failed: results.length - scores.length,
    passed: scores.filter((score) => score.passed).length,
    facts: {
      kept: scores.reduce((total, score) => total + score.factsKept, 0),
      total: scores.reduce((total, score) => total + score.factsTotal, 0),
    },
    inventedCases: scores.filter((score) => score.inventedFacts.length > 0).length,
    findingsOk: scores.filter((score) => score.findingsOk).length,
    forbiddenCases: scores.filter((score) => score.forbiddenItems.length > 0).length,
    unknownIds: scores.reduce((total, score) => total + score.unknownIds.length, 0),
    itemPrecision: average(defined(scores.map((score) => score.itemPrecision))),
    itemRecall: average(defined(scores.map((score) => score.itemRecall))),
    tokens: {
      input: results.reduce((total, result) => total + result.inputTokens, 0),
      output: results.reduce((total, result) => total + result.outputTokens, 0),
      cacheRead: results.reduce((total, result) => total + result.cacheReadTokens, 0),
    },
  };
}

/** The order of a case as the service hands it to the message renderer. */
export function diagnosisContextOf(evalCase: DiagnosisEvalCase): DiagnosisContext {
  const { order } = evalCase;
  return {
    vehicleHistory: order.history,
    odometer: order.odometer,
    warningLights: order.warningLights,
    complaint: order.complaint,
    diagnosis: order.diagnosis,
    items: order.items,
  };
}

/** The only tool the diagnosis profile has, answered from the case's catalog. */
export function runDiagnosisEvalTool(
  evalCase: DiagnosisEvalCase,
  name: string,
  input: unknown
): string {
  if (name !== 'search_parts') {
    throw new Error(`There is no tool called ${name}.`);
  }
  const query = z.object({ query: z.string().optional() }).safeParse(input).data?.query;
  return searchEvalParts(evalCase.shop.parts, query ?? '');
}
