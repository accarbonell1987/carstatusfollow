import { describe, expect, it } from 'vitest';

import { AGENT_DRAFT_JSON_SCHEMA } from '../intake-draft.js';
import { INTAKE_BASE_PROMPT, INTAKE_TOOLS } from '../intake-prompt.js';

import {
  DICTATION_PROFILE_IDS,
  DICTATION_PROFILES,
  GENERIC_TRANSCRIPTION_CONTEXT,
  isDictationProfileId,
} from './index.js';

describe('dictation profiles', () => {
  it('registers the reception with the prompt, tools and draft schema it already used', () => {
    expect(DICTATION_PROFILES.intake).toMatchObject({
      id: 'intake',
      instructions: INTAKE_BASE_PROMPT,
      tools: INTAKE_TOOLS,
      outputSchema: AGENT_DRAFT_JSON_SCHEMA,
    });
  });

  it('has a profile for every id it lists, and each names its view to the transcriber', () => {
    DICTATION_PROFILE_IDS.forEach((id) => {
      expect(DICTATION_PROFILES[id].id).toBe(id);
      expect(DICTATION_PROFILES[id].transcriptionContext).toMatch(/\.$/);
    });
    expect(DICTATION_PROFILES.intake.transcriptionContext).toBe(
      'Recepción de un vehículo en un taller mecánico.'
    );
    expect(GENERIC_TRANSCRIPTION_CONTEXT).toBe('Dictado en un taller mecánico.');
  });

  it('tells a profile id from any other text', () => {
    expect(isDictationProfileId('intake')).toBe(true);
    expect(isDictationProfileId('unknown')).toBe(false);
    expect(isDictationProfileId('toString')).toBe(false);
  });
});
