import type { ModelTotals } from '../../domain/assistant-usage.js';
import type { DictationProfileId } from '../../domain/dictation-profiles/index.js';
import type { IntakeUsage } from '../../domain/intake-draft.js';

/** What a dictation run costs, kept with the view that asked for it and who did. */
export interface NewDictationRun extends IntakeUsage {
  profile: DictationProfileId;
  createdById: string;
}

export interface DictationRun extends NewDictationRun {
  id: string;
  shopId: string;
  createdAt: Date;
}

/** Every method takes the shop first. */
export interface DictationRunRepository {
  create(shopId: string, input: NewDictationRun): Promise<DictationRun>;
  /** What the shop's runs since this date cost, one total per model. */
  totalsByModelSince(shopId: string, since: Date): Promise<ModelTotals[]>;
}
