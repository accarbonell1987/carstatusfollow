import { INTAKE_PROFILE } from './intake.js';
import {
  GENERIC_TRANSCRIPTION_CONTEXT,
  type DictationProfile,
  type DictationProfileId,
} from './profile.js';

export {
  DICTATION_PROFILE_IDS,
  GENERIC_TRANSCRIPTION_CONTEXT,
  isDictationProfileId,
  type DictationProfile,
  type DictationProfileId,
  type DictationTool,
} from './profile.js';

export {
  IntakeFormStateSchema,
  renderFormState,
  type IntakeFormState,
} from './intake-form-state.js';

export const DICTATION_PROFILES: Record<DictationProfileId, DictationProfile> = {
  intake: INTAKE_PROFILE,
};

/** What the transcriber is told about a dictation: its view's sentence, or the generic one. */
export function transcriptionContextOf(profile: DictationProfileId | null): string {
  return profile ? DICTATION_PROFILES[profile].transcriptionContext : GENERIC_TRANSCRIPTION_CONTEXT;
}
