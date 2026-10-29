import type { ModelTotals } from './assistant-usage.js';
import type { PlanAllowance } from './plan.js';

/**
 * The assistant is in every plan, paid for by CarStatus, so each plan includes a number of AI
 * credits a month (`PLAN_RESOURCES.aiCredits`). A call spends what it costs CarStatus in
 * proportion: a reception reads photos and the shop's catalog, so it is the dearest. The
 * history's summaries and questions are free; so are the microphones and the voice.
 */

/** The calls that spend credits, as the usage keeps them. */
export interface AiCallCounts {
  /** Reception drafts. */
  reception: number;
  /** Dictations a view completes, e.g. the diagnosis. */
  diagnosis: number;
  /** Answers of the shop chat. */
  chat: number;
}

export type CreditedTask = keyof AiCallCounts;

export const AI_CREDIT_COSTS: Readonly<Record<CreditedTask, number>> = {
  reception: 3,
  diagnosis: 1,
  chat: 1,
};

/** A shop on its trial has no plan, and so no quota: it gets these credits for the month. */
export const TRIAL_AI_CREDITS = 100;

/** The most credits one pack adds; more is a typo, not a sale. */
export const MAX_AI_CREDIT_PACK = 10_000;

export function creditsSpent(counts: AiCallCounts): number {
  return (Object.keys(AI_CREDIT_COSTS) as CreditedTask[]).reduce(
    (total, task) => total + counts[task] * AI_CREDIT_COSTS[task],
    0
  );
}

/** "2026-10-28" → "2026-10": the month a pack belongs to. */
export function monthKeyOf(date: string): string {
  return date.slice(0, 7);
}

/** Credits bought on top of the plan; they count for the month they were loaded in. */
export interface AiCreditPack {
  id: string;
  shopId: string;
  /** YYYY-MM in the shop's timezone. */
  month: string;
  credits: number;
  /** What Corehub's backoffice wrote, e.g. the invoice it was sold with. */
  note: string | null;
  createdAt: Date;
}

export interface NewAiCreditPack {
  month: string;
  credits: number;
  note: string | null;
}

/** A month of the shop's credits: the plan's, the packs on top, and what the calls spent. */
export interface AiCreditAllowance extends PlanAllowance {
  /** What the plan includes; null when it caps nothing (Enterprise). */
  included: number | null;
  /** Credits from packs loaded this month. */
  packs: number;
  calls: AiCallCounts;
}

/** The allowance from the plan's credits, the month's packs and its calls. */
export function toAiCreditAllowance({
  included,
  packs,
  calls,
  resetsOn,
}: {
  included: number | null;
  packs: number;
  calls: AiCallCounts;
  resetsOn: string;
}): AiCreditAllowance {
  return {
    used: creditsSpent(calls),
    limit: included === null ? null : included + packs,
    resetsOn,
    included,
    packs,
    calls,
  };
}

/** One shop's month for Corehub: what it spent, on top of what, and with which models. */
export interface ShopAiUsage {
  tenantId: string | null;
  shopName: string;
  credits: AiCreditAllowance;
  models: ModelTotals[];
}
