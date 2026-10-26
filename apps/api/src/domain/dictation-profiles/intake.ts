import { AGENT_DRAFT_JSON_SCHEMA } from '../intake-draft.js';
import { INTAKE_BASE_PROMPT, INTAKE_TOOLS } from '../intake-prompt.js';

import type { DictationProfile } from './profile.js';

/** The reception: a vehicle arrives and the front desk tells what it comes for. */
export const INTAKE_PROFILE: DictationProfile = {
  id: 'intake',
  instructions: INTAKE_BASE_PROMPT,
  tools: INTAKE_TOOLS,
  outputSchema: AGENT_DRAFT_JSON_SCHEMA,
  transcriptionContext: 'Recepción de un vehículo en un taller mecánico.',
};
