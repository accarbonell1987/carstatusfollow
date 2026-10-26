import { INTAKE_PROFILE } from './intake.js';
import type { DictationProfile, DictationProfileId } from './profile.js';

export {
  DICTATION_PROFILE_IDS,
  GENERIC_TRANSCRIPTION_CONTEXT,
  isDictationProfileId,
  type DictationProfile,
  type DictationProfileId,
  type DictationTool,
} from './profile.js';

export const DICTATION_PROFILES: Record<DictationProfileId, DictationProfile> = {
  intake: INTAKE_PROFILE,
};
