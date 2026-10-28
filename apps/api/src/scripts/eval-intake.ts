/**
 * Runs the reception assistant on evaluation cases (from `eval:export`) and scores each answer
 * against what the person confirmed: how many receptions would have opened unchanged, and
 * which fields would have needed a correction. Run it before changing the prompt or the model.
 *
 *   ANTHROPIC_API_KEY=sk-ant-... pnpm --filter @app/api eval:intake --cases intake-cases.jsonl \
 *     [--provider claude|openai|deepseek] [--model claude-opus-5-5] [--out intake-report.json]
 *
 * OpenAI reads OPENAI_API_KEY and DeepSeek DEEPSEEK_API_KEY; the model defaults to the provider's.
 *
 * It sends what the reception sends, taken from the `intake` dictation profile (layers 1 to 3,
 * without learned examples, so runs compare prompts and models, not luck). Every case is a paid
 * call on that key.
 */
import 'dotenv/config';

import { createStructuredModels, type StructuredModel } from '../assistant/index.js';
import { DICTATION_PROFILES } from '../domain/dictation-profiles/index.js';
import { AgentDraftSchema } from '../domain/intake-draft.js';
import {
  evalServiceType,
  runEvalTool,
  scoreCase,
  summarizeEval,
  type EvalCase,
  type EvalResult,
} from '../domain/intake-eval.js';
import { renderShopPrompt } from '../domain/intake-prompt.js';
import { AiDraftFailedError } from '../errors.js';

import { evalOptions, readCases, requireApiKey, writeReport } from './eval-support.js';

async function runCase(
  model: StructuredModel,
  access: { apiKey: string; model: string },
  evalCase: EvalCase
) {
  const profile = DICTATION_PROFILES.intake;
  const empty = { inputTokens: 0, outputTokens: 0, cacheReadTokens: 0 };
  try {
    const result = await model.generate({
      ...access,
      system: {
        base: profile.instructions,
        shop: renderShopPrompt({
          shopName: 'El taller',
          currency: evalCase.shop.currency,
          serviceTypes: evalCase.shop.services.map(evalServiceType),
          templates: [],
          instructions: evalCase.shop.instructions,
          vocabulary: evalCase.shop.vocabulary,
        }),
        examples: null,
      },
      tools: profile.tools,
      outputSchema: profile.outputSchema,
      message: {
        text: `The front desk wrote or dictated:\n${evalCase.said || '(nothing; only photos)'}`,
        images: [],
      },
      runTool: (name, input) => Promise.resolve(runEvalTool(evalCase, name, input)),
      failure: (reason) => new AiDraftFailedError(reason),
    });
    const { model: _model, ...tokens } = result.usage;
    const parsed = AgentDraftSchema.safeParse(result.output);
    return parsed.success
      ? { corrections: scoreCase(parsed.data, evalCase), error: null, ...tokens }
      : { corrections: null, error: 'the answer was not a draft', ...tokens };
  } catch (error) {
    return {
      corrections: null,
      error: error instanceof Error ? error.message : String(error),
      ...empty,
    };
  }
}

async function evaluate(): Promise<void> {
  const options = evalOptions({ cases: 'intake-cases.jsonl', out: 'intake-report.json' });
  const access = { apiKey: requireApiKey(options.provider), model: options.model };
  const cases = await readCases(options.cases, (value) => value as EvalCase);
  const model = createStructuredModels()[options.provider];

  const results: EvalResult[] = [];
  for (const evalCase of cases) {
    const result = { caseId: evalCase.id, ...(await runCase(model, access, evalCase)) };
    results.push(result);
    console.log(
      `${evalCase.id}: ${
        result.corrections === null
          ? `failed (${result.error})`
          : result.corrections.length === 0
            ? 'unchanged'
            : `would change ${result.corrections.join(', ')}`
      }`
    );
  }

  const report = summarizeEval(options.model, results);
  await writeReport(options.out, { report, results });
  console.log(
    `\n${options.model}: ${String(report.unchanged)} of ${String(report.cases - report.failed)} unchanged, ${String(report.failed)} failed`
  );
  report.fields.forEach(({ field, wrong }) => {
    console.log(`  ${field}: wrong in ${String(wrong)}`);
  });
  console.log(
    `Tokens: ${String(report.tokens.input)} in, ${String(report.tokens.cacheRead)} from cache, ${String(report.tokens.output)} out. Report in ${options.out}`
  );
}

evaluate().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
