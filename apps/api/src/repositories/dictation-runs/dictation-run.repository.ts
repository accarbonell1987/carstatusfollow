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

/** The runs of a period, added up. */
export interface DictationRunTotals {
  runs: number;
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
}

/** Every method takes the shop first. */
export interface DictationRunRepository {
  create(shopId: string, input: NewDictationRun): Promise<DictationRun>;
  /** What the shop's runs since this date cost in tokens. */
  totalsSince(shopId: string, since: Date): Promise<DictationRunTotals>;
}
