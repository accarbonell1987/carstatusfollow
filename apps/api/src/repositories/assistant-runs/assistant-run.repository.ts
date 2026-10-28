import type { HistoryTask, ModelTotals } from '../../domain/assistant-usage.js';
import type { IntakeUsage } from '../../domain/intake-draft.js';

/** What a call to the history's AI costs, kept with its task and who asked. */
export interface NewAssistantRun extends IntakeUsage {
  task: HistoryTask;
  createdById: string;
}

export interface AssistantRun extends NewAssistantRun {
  id: string;
  shopId: string;
  createdAt: Date;
}

/** A task's calls with one model, added up. */
export interface TaskModelTotals extends ModelTotals {
  task: HistoryTask;
}

/** Every method takes the shop first. */
export interface AssistantRunRepository {
  create(shopId: string, input: NewAssistantRun): Promise<AssistantRun>;
  /** What the shop's runs since this date cost, one total per task and model. */
  totalsSince(shopId: string, since: Date): Promise<TaskModelTotals[]>;
}
