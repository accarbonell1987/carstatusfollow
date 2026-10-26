/**
 * Runs the reception assistant on evaluation cases (from `eval:export`) and scores each answer
 * against what the person confirmed: how many receptions would have opened unchanged, and
 * which fields would have needed a correction. Run it before changing the prompt or the model.
 *
 *   ANTHROPIC_API_KEY=sk-ant-... pnpm --filter @app/api eval:intake --cases intake-cases.jsonl \
 *     [--model claude-opus-5-5] [--out intake-report.json]
 *
 * It uses the prompt in the code (layers 1 to 3, without learned examples, so runs compare
 * prompts and models, not luck). Every case is a paid call on that key.
 */
import 'dotenv/config';

import { readFile, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';

import { ClaudeStructuredModel } from '../assistant/index.js';
import { ASSISTANT_MODEL } from '../domain/assistant.js';
import { AGENT_DRAFT_JSON_SCHEMA, AgentDraftSchema } from '../domain/intake-draft.js';
import {
  runEvalTool,
  scoreCase,
  summarizeEval,
  type EvalCase,
  type EvalResult,
} from '../domain/intake-eval.js';
import { INTAKE_BASE_PROMPT, INTAKE_TOOLS, renderShopPrompt } from '../domain/intake-prompt.js';
import { AiDraftFailedError } from '../errors.js';

async function runCase(model: ClaudeStructuredModel, apiKey: string, evalCase: EvalCase) {
  const empty = { inputTokens: 0, outputTokens: 0, cacheReadTokens: 0 };
  try {
    const result = await model.generate({
      apiKey,
      system: {
        base: INTAKE_BASE_PROMPT,
        shop: renderShopPrompt({
          shopName: 'El taller',
          currency: evalCase.shop.currency,
          serviceTypes: evalCase.shop.services.map((service) => ({
            ...service,
            description: null,
            defaultLaborPrice: 0,
            createdAt: new Date(0),
            updatedAt: new Date(0),
          })),
          templates: [],
          instructions: evalCase.shop.instructions,
          vocabulary: evalCase.shop.vocabulary,
        }),
        examples: null,
      },
      tools: INTAKE_TOOLS,
      outputSchema: AGENT_DRAFT_JSON_SCHEMA,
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
  const { values } = parseArgs({
    options: {
      cases: { type: 'string', default: 'intake-cases.jsonl' },
      model: { type: 'string', default: ASSISTANT_MODEL },
      out: { type: 'string', default: 'intake-report.json' },
    },
  });
  const apiKey = process.env['ANTHROPIC_API_KEY'];
  if (!apiKey) {
    throw new Error('Set ANTHROPIC_API_KEY: every case is a call to Claude');
  }
  const cases = (await readFile(values.cases, 'utf8'))
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as EvalCase);
  const model = new ClaudeStructuredModel({ model: values.model });

  const results: EvalResult[] = [];
  for (const evalCase of cases) {
    const result = { caseId: evalCase.id, ...(await runCase(model, apiKey, evalCase)) };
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

  const report = summarizeEval(values.model, results);
  await writeFile(values.out, JSON.stringify({ report, results }, null, 2) + '\n');
  console.log(
    `\n${values.model}: ${String(report.unchanged)} of ${String(report.cases - report.failed)} unchanged, ${String(report.failed)} failed`
  );
  report.fields.forEach(({ field, wrong }) => {
    console.log(`  ${field}: wrong in ${String(wrong)}`);
  });
  console.log(
    `Tokens: ${String(report.tokens.input)} in, ${String(report.tokens.cacheRead)} from cache, ${String(report.tokens.output)} out. Report in ${values.out}`
  );
}

evaluate().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
