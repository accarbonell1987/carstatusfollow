import { AiAnswerFailedError, AiSummaryFailedError } from '../errors.js';

import {
  parseJsonAnswer,
  sendChatCompletion,
  structuredOutputFields,
  systemWithSchema,
  usageOf,
  type OpenAiCompatibleOptions,
} from './openai-compatible-chat.js';
import type { SummaryModel, SummaryModelRequest, SummaryModelResult } from './summary-model.js';

const MAX_TOKENS = 4_000;

/**
 * Summarizes a history, or answers a question about it, with any provider that speaks OpenAI's
 * chat completions: OpenAI and DeepSeek today. The instructions and the history go first and in
 * the same order every time, which is all these providers need to cache them.
 */
export class OpenAiCompatibleSummaryModel implements SummaryModel {
  constructor(private readonly options: OpenAiCompatibleOptions) {}

  async summarize(request: SummaryModelRequest): Promise<SummaryModelResult> {
    const { dialect } = this.options;
    const failed = (reason: string) =>
      request.question === undefined
        ? new AiSummaryFailedError(reason)
        : new AiAnswerFailedError(reason);
    const { completion, choice } = await sendChatCompletion(
      this.options,
      request.apiKey,
      {
        model: request.model,
        // Reading one history is light work: a short think is enough.
        ...structuredOutputFields(dialect, request.outputSchema, MAX_TOKENS, 'low'),
        messages: [
          {
            role: 'system',
            content: systemWithSchema(dialect, request.system, request.outputSchema),
          },
          {
            role: 'user',
            content:
              request.question === undefined
                ? request.history
                : `${request.history}\n\nQuestion: ${request.question}`,
          },
        ],
      },
      failed
    );
    return {
      output: parseJsonAnswer(choice, () => failed('the answer did not follow the schema')),
      usage: usageOf(completion),
    };
  }
}
