/**
 * A dictation profile is what makes the assistant know a view: the instructions it follows, the
 * lookups it may make, the shape of what it answers and the sentence that tells the
 * transcriber what is being dictated. Pure data, so the services and routes share one registry.
 */

export const DICTATION_PROFILE_IDS = ['intake', 'diagnosis'] as const;

/** Longest dictation a profile takes, in characters. */
export const MAX_DICTATION_TEXT_LENGTH = 4000;

export type DictationProfileId = (typeof DICTATION_PROFILE_IDS)[number];

/**
 * The profiles `POST /assistant/dictation/{profile}` runs. The reception is not one of them: it
 * keeps `/intake-drafts`, which also keeps the photos, the voice note and what it learns.
 */
export const SERVED_DICTATION_PROFILE_IDS = [
  'diagnosis',
] as const satisfies readonly DictationProfileId[];

export type ServedDictationProfileId = (typeof SERVED_DICTATION_PROFILE_IDS)[number];

/** A read-only tool, in the shape the model port takes (assistant/ may not be imported here). */
export interface DictationTool {
  name: string;
  description: string;
  input_schema: { type: 'object'; [key: string]: unknown };
}

export interface DictationProfile {
  id: DictationProfileId;
  /** The common base of the system prompt: how this view's dictation is read. */
  instructions: string;
  tools: readonly DictationTool[];
  /** The JSON schema the final answer must follow. */
  outputSchema: Record<string, unknown>;
  /** One sentence for the transcriber, so it hears the dictation as this view's. */
  transcriptionContext: string;
}

/** For a dictation box that has no profile: all it knows is that it is a shop. */
export const GENERIC_TRANSCRIPTION_CONTEXT = 'Dictado en un taller mecánico.';

export function isDictationProfileId(value: string): value is DictationProfileId {
  return (DICTATION_PROFILE_IDS as readonly string[]).includes(value);
}
