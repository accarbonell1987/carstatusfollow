import { DIAGNOSIS_PROFILE } from './diagnosis.js';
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
  MAX_DICTATION_TEXT_LENGTH,
  SERVED_DICTATION_PROFILE_IDS,
  type ServedDictationProfileId,
  type DictationProfile,
  type DictationProfileId,
  type DictationTool,
} from './profile.js';

export {
  DIAGNOSIS_BASE_PROMPT,
  DIAGNOSIS_FINDING_SEVERITIES,
  DIAGNOSIS_JSON_SCHEMA,
  DiagnosisDraftSchema,
  clampDiagnosisDraft,
  renderDiagnosisMessage,
  renderDiagnosisShopPrompt,
  resolveDiagnosis,
  type DiagnosisContext,
  type DiagnosisDraft,
  type DiagnosisFinding,
  type DiagnosisSuggestedItem,
  type DiagnosisSuggestion,
} from './diagnosis.js';

export {
  IntakeAnswersSchema,
  IntakeFormStateSchema,
  renderAnswers,
  renderFormState,
  type IntakeAnswers,
  type IntakeFormState,
} from './intake-form-state.js';

export const DICTATION_PROFILES: Record<DictationProfileId, DictationProfile> = {
  intake: INTAKE_PROFILE,
  diagnosis: DIAGNOSIS_PROFILE,
};

/** What the transcriber is told about a dictation: its view's sentence, or the generic one. */
export function transcriptionContextOf(profile: DictationProfileId | null): string {
  return profile ? DICTATION_PROFILES[profile].transcriptionContext : GENERIC_TRANSCRIPTION_CONTEXT;
}
