import type { Page, PageQuery } from '../../domain/pagination.js';
import type {
  NewRepairJob,
  RepairJobChanges,
  RepairJobQuery,
  RepairJobRecord,
  RepairStageChanges,
  RepairStageInput,
} from '../../domain/repair-job.js';

/** Every method takes the shop first: no query exists without it. */
export interface RepairJobRepository {
  /** Newest first. The status filter follows the stages, the same way the domain derives it. */
  list(shopId: string, query: PageQuery & RepairJobQuery): Promise<Page<RepairJobRecord>>;
  findById(shopId: string, id: string): Promise<RepairJobRecord | null>;
  /** Takes the shop's next repair number in the same transaction that creates the repair. */
  create(shopId: string, input: NewRepairJob): Promise<RepairJobRecord>;
  update(shopId: string, id: string, changes: RepairJobChanges): Promise<RepairJobRecord | null>;
  delete(shopId: string, id: string): Promise<boolean>;
  /** Appends the stage after the last one. */
  addStage(shopId: string, jobId: string, stage: RepairStageInput): Promise<boolean>;
  updateStage(
    shopId: string,
    jobId: string,
    stageId: string,
    changes: RepairStageChanges
  ): Promise<boolean>;
  /** Closes the gap, so positions stay 0..n-1. */
  deleteStage(shopId: string, jobId: string, stageId: string): Promise<boolean>;
  /** Positions follow the order of the ids, which are every stage of the repair. */
  reorderStages(shopId: string, jobId: string, stageIds: readonly string[]): Promise<void>;
  /** Whether a stage of any repair already has this order. */
  isOrderLinked(shopId: string, serviceOrderId: string): Promise<boolean>;
}
