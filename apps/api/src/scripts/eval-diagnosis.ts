/**
 * Runs the diagnosis dictation on hand-written cases (evals/diagnosis-cases.jsonl) and scores
 * each answer: which facts of the dictation the diagnosis kept, what it invented, whether the
 * findings and their urgency came out, which catalog items it suggested and whether any id was
 * made up. Run it before changing the diagnosis prompt, its tools or the model.
 *
 *   ANTHROPIC_API_KEY=sk-ant-... pnpm --filter @app/api eval:diagnosis \
 *     [--cases evals/diagnosis-cases.jsonl] [--provider claude|openai|deepseek] \
 *     [--model claude-opus-5-5] [--out diagnosis-report.json]
 *
 * OpenAI reads OPENAI_API_KEY and DeepSeek DEEPSEEK_API_KEY; the model defaults to the provider's.
 *
 * It sends what the service sends (the profile's instructions, the shop's services and words,
 * the order and the dictation in the message), without the vehicle's real history. Every case is
 * a paid call on that key.
 */
import 'dotenv/config';

import { createStructuredModels, type StructuredModel } from '../assistant/index.js';
import {
  DiagnosisEvalCaseSchema,
  diagnosisContextOf,
  runDiagnosisEvalTool,
  scoreDiagnosisCase,
  summarizeDiagnosisEval,
  type DiagnosisEvalCase,
  type DiagnosisEvalResult,
} from '../domain/diagnosis-eval.js';
import {
  DICTATION_PROFILES,
  DiagnosisDraftSchema,
  renderDiagnosisMessage,
  renderDiagnosisShopPrompt,
} from '../domain/dictation-profiles/index.js';
import { evalServiceType } from '../domain/intake-eval.js';
import { AiDictationFailedError } from '../errors.js';

import { evalOptions, readCases, requireApiKey, writeReport } from './eval-support.js';

async function runCase(
  model: StructuredModel,
  access: { apiKey: string; model: string },
  evalCase: DiagnosisEvalCase
) {
  const profile = DICTATION_PROFILES.diagnosis;
  const empty = { inputTokens: 0, outputTokens: 0, cacheReadTokens: 0 };
  try {
    const result = await model.generate({
      ...access,
      system: {
        base: profile.instructions,
        shop: renderDiagnosisShopPrompt({
          shopName: 'El taller',
          currency: evalCase.shop.currency,
          serviceTypes: evalCase.shop.services.map(evalServiceType),
          instructions: evalCase.shop.instructions,
          vocabulary: evalCase.shop.vocabulary,
        }),
        examples: null,
      },
      tools: profile.tools,
      outputSchema: profile.outputSchema,
      message: {
        text: renderDiagnosisMessage(diagnosisContextOf(evalCase), evalCase.said),
        images: [],
      },
      runTool: (name, input) => Promise.resolve(runDiagnosisEvalTool(evalCase, name, input)),
      failure: (reason) => new AiDictationFailedError(reason),
    });
    const { model: _model, ...tokens } = result.usage;
    const parsed = DiagnosisDraftSchema.safeParse(result.output);
    return parsed.success
      ? { score: scoreDiagnosisCase(parsed.data, evalCase), error: null, ...tokens }
      : { score: null, error: 'the answer was not a diagnosis', ...tokens };
  } catch (error) {
    return {
      score: null,
      error: error instanceof Error ? error.message : String(error),
      ...empty,
    };
  }
}

/** One line per case: pass, or what went wrong. */
function describe(result: DiagnosisEvalResult): string {
  const { score } = result;
  if (score === null) {
    return `failed (${result.error ?? 'no answer'})`;
  }
  if (score.passed) {
    return 'passed';
  }
  return [
    score.missingFacts.length > 0 && `lost ${score.missingFacts.join('; ')}`,
    score.inventedFacts.length > 0 && `invented ${score.inventedFacts.join('; ')}`,
    !score.findingsOk && 'findings off',
    score.forbiddenItems.length > 0 && `forbidden ${score.forbiddenItems.join(', ')}`,
    score.unknownIds.length > 0 && `unknown ids ${score.unknownIds.join(', ')}`,
    score.itemRecall !== null && score.itemRecall < 1 && 'items missing',
    score.itemRecall === null && score.itemPrecision === 0 && 'items where none fit',
  ]
    .filter(Boolean)
    .join(', ');
}

const percent = (value: number | null) =>
  value === null ? 'n/a' : `${String(Math.round(value * 100))}%`;

async function evaluate(): Promise<void> {
  const options = evalOptions({
    cases: 'evals/diagnosis-cases.jsonl',
    out: 'diagnosis-report.json',
  });
  const access = { apiKey: requireApiKey(options.provider), model: options.model };
  const cases = await readCases(options.cases, (value) => DiagnosisEvalCaseSchema.parse(value));
  const model = createStructuredModels()[options.provider];

  const results: DiagnosisEvalResult[] = [];
  for (const evalCase of cases) {
    const result = { caseId: evalCase.id, ...(await runCase(model, access, evalCase)) };
    results.push(result);
    console.log(`${evalCase.id}: ${describe(result)}`);
  }

  const report = summarizeDiagnosisEval(options.model, results);
  await writeReport(options.out, { report, results });
  console.log(
    `\n${options.model}: ${String(report.passed)} of ${String(report.cases - report.failed)} passed, ${String(report.failed)} failed`
  );
  console.log(
    `  Facts kept: ${String(report.facts.kept)} of ${String(report.facts.total)}. Cases that invented: ${String(report.inventedCases)}. Findings ok: ${String(report.findingsOk)} of ${String(report.cases - report.failed)}`
  );
  console.log(
    `  Items: precision ${percent(report.itemPrecision)}, recall ${percent(report.itemRecall)}, forbidden in ${String(report.forbiddenCases)} cases, unknown ids ${String(report.unknownIds)}`
  );
  console.log(
    `Tokens: ${String(report.tokens.input)} in, ${String(report.tokens.cacheRead)} from cache, ${String(report.tokens.output)} out. Report in ${options.out}`
  );
}

evaluate().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
