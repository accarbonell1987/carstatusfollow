import type { IntakeUsage } from '../domain/intake-draft.js';

/** A read-only tool the model may call while it prepares a draft. */
export interface IntakeToolDefinition {
  name: string;
  description: string;
  input_schema: { type: 'object'; [key: string]: unknown };
}

export interface IntakeImage {
  data: Uint8Array;
  contentType: string;
}

export interface IntakeModelRequest {
  /** The shop's own key: each shop pays for its receptions. */
  apiKey: string;
  /**
   * The common base first, the shop's data and instructions after, then its learned examples,
   * so each part stays cached as long as it does not change.
   */
  system: { base: string; shop: string; examples: string | null };
  tools: readonly IntakeToolDefinition[];
  /** The JSON schema the final answer must follow. */
  outputSchema: Record<string, unknown>;
  message: { text: string; images: readonly IntakeImage[] };
  /** Runs a tool call and returns what the model reads; throwing tells the model it failed. */
  runTool: (name: string, input: unknown) => Promise<string>;
}

export interface IntakeModelResult {
  /** The final answer, parsed but not yet checked against the draft's schema. */
  output: unknown;
  usage: IntakeUsage;
}

/** Whatever prepares a draft: Claude in the API, a fake in tests. */
export interface IntakeModel {
  draft(request: IntakeModelRequest): Promise<IntakeModelResult>;
}
