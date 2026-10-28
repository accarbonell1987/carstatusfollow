import { z } from 'zod';

import type { IntakeUsage } from '../domain/intake-draft.js';
import type { LanguageProvider } from '../domain/language-model.js';

import type { ToolDefinition } from './structured-model.js';

/** One turn of the conversation the person is having with the assistant. */
export interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

export type ChatLinkKind = 'order' | 'vehicle' | 'customer';

/** A record of the shop the answer mentions, so the person can open it from the chat. */
export interface ChatLink {
  kind: ChatLinkKind;
  id: string;
  label: string;
}

export interface ChatModelRequest {
  /** The shop's own key: each shop pays for its own chats. */
  apiKey: string;
  /** One of the provider's models in domain/language-model.ts. */
  model: string;
  system: string;
  /** The conversation so far, oldest first, ending with the question to answer. */
  messages: readonly ChatTurn[];
  tools: readonly ToolDefinition[];
  /** Runs a tool call and returns what the model reads; throwing tells the model it failed. */
  runTool: (name: string, input: unknown) => Promise<string>;
  /**
   * What the caller throws when the answer is unusable (declined, cut short, not matching the
   * schema, too many lookups), so the chat reports its own failure.
   */
  failure: (reason: string) => Error;
}

export interface ChatModelResult {
  /** Free text for the person, in the language they wrote in. */
  answer: string;
  links: ChatLink[];
  usage: IntakeUsage;
}

/**
 * Whatever answers a question in the shop's chat: Claude, OpenAI or DeepSeek in the API, a fake in
 * tests. Each adapter runs its provider's tool loop and asks for the final answer as JSON in
 * `CHAT_OUTPUT_SCHEMA`, so the links come back reliable instead of buried in the text.
 */
export interface ChatModel {
  chat(request: ChatModelRequest): Promise<ChatModelResult>;
}

/** One adapter per provider the shop can pick. */
export type ChatModels = Record<LanguageProvider, ChatModel>;

/** The shape of the final answer; strict-mode friendly (every key required, no extras). */
export const CHAT_OUTPUT_SCHEMA = {
  type: 'object',
  properties: {
    answer: { type: 'string' },
    links: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          kind: { type: 'string', enum: ['order', 'vehicle', 'customer'] },
          id: { type: 'string' },
          label: { type: 'string' },
        },
        required: ['kind', 'id', 'label'],
        additionalProperties: false,
      },
    },
  },
  required: ['answer', 'links'],
  additionalProperties: false,
} as const;

const ChatAnswerSchema = z.object({
  answer: z.string().min(1),
  links: z.array(
    z.object({
      kind: z.enum(['order', 'vehicle', 'customer']),
      id: z.string().min(1),
      label: z.string(),
    })
  ),
});

/** The parsed final answer, checked against the schema it was asked to follow. */
export function readChatAnswer(
  output: unknown,
  failure: (reason: string) => Error
): { answer: string; links: ChatLink[] } {
  const parsed = ChatAnswerSchema.safeParse(output);
  if (!parsed.success) {
    throw failure('the answer did not follow the schema');
  }
  return parsed.data;
}
