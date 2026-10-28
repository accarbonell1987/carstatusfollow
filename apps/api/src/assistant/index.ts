import type { ChatModels } from './chat-model.js';
import { ClaudeChatModel } from './claude-chat-model.js';
import { ClaudeStructuredModel } from './claude-structured-model.js';
import { ClaudeSummaryModel } from './claude-summary-model.js';
import { OpenAiCompatibleChatModel } from './openai-compatible-chat-model.js';
import type { OpenAiCompatibleOptions } from './openai-compatible-chat.js';
import { OpenAiCompatibleStructuredModel } from './openai-compatible-structured-model.js';
import { OpenAiCompatibleSummaryModel } from './openai-compatible-summary-model.js';
import type { StructuredModels } from './structured-model.js';
import type { SummaryModels } from './summary-model.js';

export type {
  ChatLink,
  ChatLinkKind,
  ChatModel,
  ChatModelRequest,
  ChatModelResult,
  ChatModels,
  ChatTurn,
} from './chat-model.js';
export { CHAT_OUTPUT_SCHEMA } from './chat-model.js';
export { ClaudeChatModel, type ClaudeChatModelOptions } from './claude-chat-model.js';
export { OpenAiCompatibleChatModel } from './openai-compatible-chat-model.js';
export { FakeChatModel, type FakeChatTurn } from './fake-chat-model.js';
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

/** The providers a shop can pick for the shop assistant's chat, each with its adapter. */
export function createChatModels(): ChatModels {
  return {
    claude: new ClaudeChatModel(),
    openai: new OpenAiCompatibleChatModel(OPENAI),
    deepseek: new OpenAiCompatibleChatModel(DEEPSEEK),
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
