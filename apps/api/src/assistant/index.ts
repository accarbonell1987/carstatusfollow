import { ClaudeStructuredModel } from './claude-structured-model.js';
import { ClaudeSummaryModel } from './claude-summary-model.js';
import type { OpenAiCompatibleOptions } from './openai-compatible-chat.js';
import { OpenAiCompatibleStructuredModel } from './openai-compatible-structured-model.js';
import { OpenAiCompatibleSummaryModel } from './openai-compatible-summary-model.js';
import type { StructuredModels } from './structured-model.js';
import type { SummaryModels } from './summary-model.js';

export type {
  ModelImage,
  StructuredModel,
  StructuredModelRequest,
  StructuredModelResult,
  StructuredModels,
  ToolDefinition,
} from './structured-model.js';
export {
  ClaudeStructuredModel,
  type ClaudeStructuredModelOptions,
} from './claude-structured-model.js';
export { FakeStructuredModel, type FakeToolCall } from './fake-structured-model.js';
export type {
  SummaryModel,
  SummaryModelRequest,
  SummaryModelResult,
  SummaryModels,
} from './summary-model.js';
export { ClaudeSummaryModel, type ClaudeSummaryModelOptions } from './claude-summary-model.js';
export type { ChatCompletionsDialect, OpenAiCompatibleOptions } from './openai-compatible-chat.js';
export { OpenAiCompatibleStructuredModel } from './openai-compatible-structured-model.js';
export { OpenAiCompatibleSummaryModel } from './openai-compatible-summary-model.js';
export { FakeSummaryModel } from './fake-summary-model.js';

/** OpenAI and DeepSeek speak the same chat completions, each in its own dialect. */
const OPENAI: OpenAiCompatibleOptions = {
  provider: 'OpenAI',
  baseUrl: 'https://api.openai.com/v1',
  dialect: 'openai',
};
const DEEPSEEK: OpenAiCompatibleOptions = {
  provider: 'DeepSeek',
  baseUrl: 'https://api.deepseek.com',
  dialect: 'deepseek',
};

/** The providers a shop can pick for the reception and the dictations, each with its adapter. */
export function createStructuredModels(): StructuredModels {
  return {
    claude: new ClaudeStructuredModel(),
    openai: new OpenAiCompatibleStructuredModel(OPENAI),
    deepseek: new OpenAiCompatibleStructuredModel(DEEPSEEK),
  };
}

/** The providers a shop can pick for its summaries, each with its own adapter. */
export function createSummaryModels(): SummaryModels {
  return {
    claude: new ClaudeSummaryModel(),
    openai: new OpenAiCompatibleSummaryModel(OPENAI),
    deepseek: new OpenAiCompatibleSummaryModel(DEEPSEEK),
  };
}
