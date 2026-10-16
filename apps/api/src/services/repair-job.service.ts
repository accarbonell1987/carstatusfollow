import type { CalendarDate } from '../domain/maintenance.js';
import type { Page, PageQuery } from '../domain/pagination.js';
import {
  describeRepairJob,
  MAX_REPAIR_STAGES,
  type RepairJob,
  type RepairJobChanges,
  type RepairJobQuery,
  type RepairStageChanges,
  type RepairStageInput,
} from '../domain/repair-job.js';
import {
  LastRepairStageError,
  NotFoundError,
  RepairJobClosedError,
  RepairJobHasOrdersError,
  RepairOrderAlreadyLinkedError,
  RepairOrderOtherVehicleError,
  RepairStageHasOrderError,
  RepairStageLimitReachedError,
  ValidationError,
} from '../errors.js';
import { blankToNull } from '../lib/text.js';
import type { RepairJobRepository } from '../repositories/repair-jobs/index.js';
import type { VehicleRepository } from '../repositories/vehicles/index.js';

import type { ServiceOrderService } from './service-order.service.js';

/** A stage as people write it; text is trimmed and blanks become null. */
export interface RepairStageRequest {
  title: string;
  customerNote?: string | null | undefined;
  isExternal?: boolean | undefined;
  estimatedAmount?: number | null | undefined;
  estimatedEndDate?: CalendarDate | null | undefined;
}

export interface OpenRepairJob {
  vehicleId: string;
  title: string;
  summary?: string | null | undefined;
  estimatedEndDate?: CalendarDate | null | undefined;
  areCostsVisible?: boolean | undefined;
  stages: RepairStageRequest[];
}

export interface RepairJobUpdate {
  title?: string | undefined;
  summary?: string | null | undefined;
  estimatedEndDate?: CalendarDate | null | undefined;
  areCostsVisible?: boolean | undefined;
  /** A reason pauses the repair; null resumes it. */
  holdReason?: string | null | undefined;
  isCancelled?: boolean | undefined;
}

export type RepairStageUpdate = Partial<RepairStageRequest> & { isSkipped?: boolean | undefined };

interface RepairJobDependencies {
  vehicles: Pick<VehicleRepository, 'findById'>;
  /** Stage orders are ordinary orders: opened and read through their own service. */
  orders: Pick<ServiceOrderService, 'open' | 'get'>;
}

export class RepairJobService {
  constructor(
    private readonly repository: RepairJobRepository,
    private readonly dependencies: RepairJobDependencies
  ) {}

  async list(shopId: string, query: PageQuery & RepairJobQuery): Promise<Page<RepairJob>> {
    const page = await this.repository.list(shopId, query);
    return { ...page, data: page.data.map(describeRepairJob) };
  }

  async get(shopId: string, id: string): Promise<RepairJob> {
    const record = await this.repository.findById(shopId, id);
    if (!record) {
      throw new NotFoundError('RepairJob', id);
    }
    return describeRepairJob(record);
  }

  /** Opens a repair for a vehicle of this shop with its planned stages; no orders yet. */
  async open(shopId: string, input: OpenRepairJob): Promise<RepairJob> {
    const vehicle = await this.dependencies.vehicles.findById(shopId, input.vehicleId);
    if (!vehicle) {
      throw new NotFoundError('Vehicle', input.vehicleId);
    }
    if (input.stages.length === 0) {
      throw new LastRepairStageError();
    }
    if (input.stages.length > MAX_REPAIR_STAGES) {
      throw new RepairStageLimitReachedError(MAX_REPAIR_STAGES);
    }
    const record = await this.repository.create(shopId, {
      vehicleId: vehicle.id,
      customerId: vehicle.customerId,
      title: requiredText(input.title, 'A repair needs a title'),
      summary: blankToNull(input.summary),
      estimatedEndDate: input.estimatedEndDate ?? null,
      areCostsVisible: input.areCostsVisible ?? true,
      stages: input.stages.map(toStageInput),
    });
    return describeRepairJob(record);
  }

  /** Cancelling and reopening are the only changes a cancelled repair takes. */
  async update(shopId: string, id: string, update: RepairJobUpdate): Promise<RepairJob> {
    const job = await this.get(shopId, id);
    const changes: RepairJobChanges = {};
    if (update.isCancelled !== undefined) {
      changes.cancelledAt = update.isCancelled ? (job.cancelledAt ?? new Date()) : null;
    } else if (job.status === 'cancelled') {
      throw new RepairJobClosedError();
    }
    if (update.title !== undefined) {
      changes.title = requiredText(update.title, 'A repair needs a title');
    }
    if (update.summary !== undefined) {
      changes.summary = blankToNull(update.summary);
    }
    if (update.estimatedEndDate !== undefined) {
      changes.estimatedEndDate = update.estimatedEndDate;
    }
    if (update.areCostsVisible !== undefined) {
      changes.areCostsVisible = update.areCostsVisible;
    }
    if (update.holdReason !== undefined) {
      changes.holdReason = blankToNull(update.holdReason);
    }
    return this.save(shopId, id, changes);
  }

  /** A repair whose stages have orders is history; it can be cancelled, not deleted. */
  async delete(shopId: string, id: string): Promise<void> {
    const job = await this.get(shopId, id);
    if (job.stages.some((stage) => stage.order)) {
      throw new RepairJobHasOrdersError();
    }
    await this.repository.delete(shopId, id);
  }

  async addStage(shopId: string, jobId: string, request: RepairStageRequest): Promise<RepairJob> {
    const job = await this.getWritable(shopId, jobId);
    if (job.stages.length >= MAX_REPAIR_STAGES) {
      throw new RepairStageLimitReachedError(MAX_REPAIR_STAGES);
    }
    await this.repository.addStage(shopId, jobId, toStageInput(request));
    return this.get(shopId, jobId);
  }

  async updateStage(
    shopId: string,
    jobId: string,
    stageId: string,
    update: RepairStageUpdate
  ): Promise<RepairJob> {
    const stage = this.findStage(await this.getWritable(shopId, jobId), stageId);
    const changes: RepairStageChanges = {};
    if (update.title !== undefined) {
      changes.title = requiredText(update.title, 'A stage needs a title');
    }
    if (update.customerNote !== undefined) {
      changes.customerNote = blankToNull(update.customerNote);
    }
    if (update.isExternal !== undefined) {
      changes.isExternal = update.isExternal;
    }
    if (update.estimatedAmount !== undefined) {
      changes.estimatedAmount = update.estimatedAmount;
    }
    if (update.estimatedEndDate !== undefined) {
      changes.estimatedEndDate = update.estimatedEndDate;
    }
    if (update.isSkipped !== undefined) {
      // A stage with an order follows it; cancelling the order is how it gets skipped.
      if (update.isSkipped && stage.order) {
        throw new RepairStageHasOrderError();
      }
      changes.isSkipped = update.isSkipped;
    }
    await this.repository.updateStage(shopId, jobId, stageId, changes);
    return this.get(shopId, jobId);
  }

  async deleteStage(shopId: string, jobId: string, stageId: string): Promise<RepairJob> {
    const job = await this.getWritable(shopId, jobId);
    if (this.findStage(job, stageId).order) {
      throw new RepairStageHasOrderError();
    }
    if (job.stages.length === 1) {
      throw new LastRepairStageError();
    }
    await this.repository.deleteStage(shopId, jobId, stageId);
    return this.get(shopId, jobId);
  }

  /** The ids must be exactly the repair's stages, in their new order. */
  async reorderStages(
    shopId: string,
    jobId: string,
    stageIds: readonly string[]
  ): Promise<RepairJob> {
    const job = await this.getWritable(shopId, jobId);
    const current = new Set(job.stages.map((stage) => stage.id));
    if (
      stageIds.length !== current.size ||
      new Set(stageIds).size !== current.size ||
      stageIds.some((id) => !current.has(id))
    ) {
      throw new ValidationError('List every stage of the repair exactly once');
    }
    await this.repository.reorderStages(shopId, jobId, stageIds);
    return this.get(shopId, jobId);
  }

  /** Opens an ordinary order for the stage: the repair's vehicle, the stage title as complaint. */
  async openStageOrder(
    shopId: string,
    jobId: string,
    stageId: string,
    { odometerIn }: { odometerIn: number | null }
  ): Promise<RepairJob> {
    const job = await this.getWritable(shopId, jobId);
    const stage = this.findStage(job, stageId);
    if (stage.order) {
      throw new RepairStageHasOrderError();
    }
    const order = await this.dependencies.orders.open(shopId, {
      vehicleId: job.vehicle.id,
      odometerIn,
      complaint: stage.title,
      notes: null,
    });
    await this.repository.updateStage(shopId, jobId, stageId, {
      serviceOrderId: order.id,
      isSkipped: false,
    });
    return this.get(shopId, jobId);
  }

  /** Links an order opened before, such as the diagnosis visit that found the problem. */
  async linkStageOrder(
    shopId: string,
    jobId: string,
    stageId: string,
    serviceOrderId: string
  ): Promise<RepairJob> {
    const job = await this.getWritable(shopId, jobId);
    if (this.findStage(job, stageId).order) {
      throw new RepairStageHasOrderError();
    }
    const order = await this.dependencies.orders.get(shopId, serviceOrderId);
    if (order.vehicle.id !== job.vehicle.id) {
      throw new RepairOrderOtherVehicleError();
    }
    if (await this.repository.isOrderLinked(shopId, serviceOrderId)) {
      throw new RepairOrderAlreadyLinkedError();
    }
    await this.repository.updateStage(shopId, jobId, stageId, {
      serviceOrderId,
      isSkipped: false,
    });
    return this.get(shopId, jobId);
  }

  /** The order stays as it is; only the stage lets go of it and is pending again. */
  async unlinkStageOrder(shopId: string, jobId: string, stageId: string): Promise<RepairJob> {
    const job = await this.getWritable(shopId, jobId);
    if (!this.findStage(job, stageId).order) {
      throw new NotFoundError('RepairStageOrder', stageId);
    }
    await this.repository.updateStage(shopId, jobId, stageId, { serviceOrderId: null });
    return this.get(shopId, jobId);
  }

  private async getWritable(shopId: string, id: string): Promise<RepairJob> {
    const job = await this.get(shopId, id);
    if (job.status === 'cancelled') {
      throw new RepairJobClosedError();
    }
    return job;
  }

  private findStage(job: RepairJob, stageId: string): RepairJob['stages'][number] {
    const stage = job.stages.find((candidate) => candidate.id === stageId);
    if (!stage) {
      throw new NotFoundError('RepairStage', stageId);
    }
    return stage;
  }

  private async save(shopId: string, id: string, changes: RepairJobChanges): Promise<RepairJob> {
    const updated = await this.repository.update(shopId, id, changes);
    if (!updated) {
      throw new NotFoundError('RepairJob', id);
    }
    return describeRepairJob(updated);
  }
}

function toStageInput(request: RepairStageRequest): RepairStageInput {
  return {
    title: requiredText(request.title, 'A stage needs a title'),
    customerNote: blankToNull(request.customerNote),
    isExternal: request.isExternal ?? false,
    estimatedAmount: request.estimatedAmount ?? null,
    estimatedEndDate: request.estimatedEndDate ?? null,
  };
}

function requiredText(value: string, message: string): string {
  const text = blankToNull(value);
  if (text === null) {
    throw new ValidationError(message);
  }
  return text;
}
