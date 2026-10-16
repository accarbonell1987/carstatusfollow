/**
 * A plan of stages the shop saves once and starts repairs from, so "cigüeñal fundido" is not
 * typed stage by stage every time. A repair copies the stages when it opens; changing the
 * template later never touches repairs already open.
 */

/** What a repair stage starts with. Dates and orders are the repair's own. */
export interface RepairTemplateStage {
  title: string;
  customerNote: string | null;
  isExternal: boolean;
  estimatedAmount: number | null;
}

export interface RepairTemplate {
  id: string;
  /** Also the title a repair opened from it starts with. */
  name: string;
  summary: string | null;
  /** In position order. */
  stages: RepairTemplateStage[];
  createdAt: Date;
  updatedAt: Date;
}

export interface RepairTemplateInput {
  name: string;
  summary: string | null;
  stages: RepairTemplateStage[];
}
