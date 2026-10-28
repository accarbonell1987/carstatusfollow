import type { IntakeUsage } from '../domain/intake-draft.js';
import type { LanguageProvider } from '../domain/language-model.js';

/** A read-only tool the model may call while it prepares its answer. */
export interface ToolDefinition {
  name: string;
  description: string;
  input_schema: { type: 'object'; [key: string]: unknown };
}

export interface ModelImage {
  data: Uint8Array;
  contentType: string;
}

export interface StructuredModelRequest {
  /** The shop's own key: each shop pays for its own dictations. */
  apiKey: string;
  /** One of the provider's models in domain/language-model.ts. */
  model: string;
  /**
   * The common base first, the shop's data and instructions after, then its learned examples,
   * so each part stays cached as long as it does not change.
   */
  system: { base: string; shop: string; examples: string | null };
  tools: readonly ToolDefinition[];
  /** The JSON schema the final answer must follow. */
  outputSchema: Record<string, unknown>;
  message: { text: string; images: readonly ModelImage[] };
  /** Runs a tool call and returns what the model reads; throwing tells the model it failed. */
  runTool: (name: string, input: unknown) => Promise<string>;
  /**
   * What the caller throws when the answer is unusable (declined, cut short, not matching the
   * schema, too many lookups), so each view reports its own failure.
   */
  failure: (reason: string) => Error;
}

export interface StructuredModelResult {
  /** The final answer, parsed but not yet checked against the caller's schema. */
  output: unknown;
  usage: IntakeUsage;
}

/**
 * Whatever answers a view's dictation as structured output: Claude, OpenAI or DeepSeek in the
 * API, a fake in tests. Each adapter runs its provider's tool loop and turns its stops and errors
 * into the same result and the same failures, so a view never knows who answered.
 */
export interface StructuredModel {
  generate(request: StructuredModelRequest): Promise<StructuredModelResult>;
}

/** One adapter per provider the shop can pick. */
export type StructuredModels = Record<LanguageProvider, StructuredModel>;
