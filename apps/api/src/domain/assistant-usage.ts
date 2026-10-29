import { providerOfModel, type LanguageProvider } from './language-model.js';

/**
 * What the assistant's AI did for a shop, per task and per model: the owner sees which IA each
 * task used and what it cost in tokens, whatever provider answered.
 */

/** The tasks that call a language model; reception counts drafts, the rest their runs. */
export const ASSISTANT_TASKS = ['reception', 'diagnosis', 'summary', 'question', 'chat'] as const;

export type AssistantTask = (typeof ASSISTANT_TASKS)[number];

/** The tasks kept as assistant runs: the history's, and the shop chat's. */
export type HistoryTask = Extract<AssistantTask, 'summary' | 'question' | 'chat'>;

export interface TokenTotals {
  input: number;
  output: number;
  cacheRead: number;
}

/** One model's calls in a period, added up. */
export interface ModelTotals {
  model: string;
  runs: number;
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
}

export interface TaskModelUsage {
  task: AssistantTask;
  /** Null for a model id no provider in the list uses. */
  provider: LanguageProvider | null;
  model: string;
  runs: number;
  tokens: TokenTotals;
}

/** A call as stored: its model and what it cost. */
export interface ModelCall {
  model: string;
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
}

/** The calls of a period, one total per model. */
export function totalsByModel(calls: readonly ModelCall[]): ModelTotals[] {
  const totals = new Map<string, ModelTotals>();
  for (const call of calls) {
    const total = totals.get(call.model) ?? {
      model: call.model,
      runs: 0,
      inputTokens: 0,
      outputTokens: 0,
      cacheReadTokens: 0,
    };
    totals.set(call.model, {
      ...total,
      runs: total.runs + 1,
      inputTokens: total.inputTokens + call.inputTokens,
      outputTokens: total.outputTokens + call.outputTokens,
      cacheReadTokens: total.cacheReadTokens + call.cacheReadTokens,
    });
  }
  return [...totals.values()];
}

/** Totals of the same model from several tables, as one per model. */
export function mergeModelTotals(totals: readonly ModelTotals[]): ModelTotals[] {
  const merged = new Map<string, ModelTotals>();
  for (const total of totals) {
    const current = merged.get(total.model);
    merged.set(
      total.model,
      current
        ? {
            model: total.model,
            runs: current.runs + total.runs,
            inputTokens: current.inputTokens + total.inputTokens,
            outputTokens: current.outputTokens + total.outputTokens,
            cacheReadTokens: current.cacheReadTokens + total.cacheReadTokens,
          }
        : total
    );
  }
  return [...merged.values()];
}

/** A task's totals as the panel shows them, the most used model first. */
export function taskUsage(task: AssistantTask, totals: readonly ModelTotals[]): TaskModelUsage[] {
  return totals
    .filter((total) => total.runs > 0)
    .map((total) => ({
      task,
      provider: providerOfModel(total.model),
      model: total.model,
      runs: total.runs,
      tokens: {
        input: total.inputTokens,
        output: total.outputTokens,
        cacheRead: total.cacheReadTokens,
      },
    }))
    .sort((left, right) => right.runs - left.runs);
}

export function sumTokens(usages: readonly TaskModelUsage[]): TokenTotals {
  return usages.reduce(
    (total, usage) => ({
      input: total.input + usage.tokens.input,
      output: total.output + usage.tokens.output,
      cacheRead: total.cacheRead + usage.tokens.cacheRead,
    }),
    { input: 0, output: 0, cacheRead: 0 }
  );
}
