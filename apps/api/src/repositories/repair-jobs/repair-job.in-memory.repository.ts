import type { Page, PageQuery } from '../../domain/pagination.js';
import {
  describeRepairJob,
  matchesRepairStatus,
  type NewRepairJob,
  type RepairJobChanges,
  type RepairJobQuery,
  type RepairJobRecord,
  type RepairStageChanges,
  type RepairStageInput,
  type RepairStageOrder,
} from '../../domain/repair-job.js';
import { normalizePlate } from '../../domain/vehicle.js';

import type { RepairJobRepository } from './repair-job.repository.js';

type Parties = Pick<RepairJobRecord, 'vehicle' | 'customer'>;

interface StoredStage extends Omit<RepairJobRecord['stages'][number], 'order'> {
  serviceOrderId: string | null;
}

interface StoredJob extends Omit<RepairJobRecord, 'stages'> {
  shopId: string;
  stages: StoredStage[];
}

/**
 * In-memory implementation for tests. Vehicle, customer and order summaries come from the
 * callbacks, the way the Prisma implementation joins them.
 */
export class RepairJobInMemoryRepository implements RepairJobRepository {
  private jobs: StoredJob[] = [];
  private readonly counters = new Map<string, number>();
  private nextId = 1;

  constructor(
    private readonly findParties: (shopId: string, input: NewRepairJob) => Parties,
    private readonly findOrder: (shopId: string, id: string) => Promise<RepairStageOrder | null>
  ) {}

  async list(
    shopId: string,
    { page, pageSize, search, status, vehicleId, serviceOrderId }: PageQuery & RepairJobQuery
  ): Promise<Page<RepairJobRecord>> {
    const needle = search?.toLowerCase();
    const candidates = this.jobs
      .filter((job) => job.shopId === shopId)
      .filter((job) => !vehicleId || job.vehicle.id === vehicleId)
      .filter(
        (job) =>
          !serviceOrderId || job.stages.some((stage) => stage.serviceOrderId === serviceOrderId)
      )
      .filter(
        (job) =>
          !needle ||
          String(job.number) === needle.replace(/^#/, '') ||
          (job.vehicle.plate?.includes(normalizePlate(needle)) ?? false) ||
          [job.title, job.vehicle.make, job.vehicle.model, job.customer.name].some((value) =>
            value.toLowerCase().includes(needle)
          )
      )
      .sort((first, second) => second.number - first.number);
    const records = await Promise.all(candidates.map((job) => this.toRecord(job)));
    const matches = records.filter(
      (record) => !status || matchesRepairStatus(describeRepairJob(record).status, status)
    );
    const data = matches.slice((page - 1) * pageSize, page * pageSize);
    return { data, total: matches.length, page, pageSize };
  }

  async findById(shopId: string, id: string): Promise<RepairJobRecord | null> {
    const found = this.find(shopId, id);
    return found ? this.toRecord(found) : null;
  }

  async create(shopId: string, input: NewRepairJob): Promise<RepairJobRecord> {
    const number = (this.counters.get(shopId) ?? 0) + 1;
    this.counters.set(shopId, number);
    const now = new Date();
    const job: StoredJob = {
      ...this.findParties(shopId, input),
      id: `repair-${String(this.nextId++)}`,
      shopId,
      number,
      title: input.title,
      summary: input.summary,
      estimatedEndDate: input.estimatedEndDate,
      areCostsVisible: input.areCostsVisible,
      holdReason: null,
      cancelledAt: null,
      startedAt: now,
      createdAt: now,
      updatedAt: now,
      stages: input.stages.map((stage, position) => this.newStage(stage, position)),
    };
    this.jobs.push(job);
    return this.toRecord(job);
  }

  async update(
    shopId: string,
    id: string,
    changes: RepairJobChanges
  ): Promise<RepairJobRecord | null> {
    const found = this.find(shopId, id);
    if (!found) {
      return null;
    }
    Object.assign(found, changes, { updatedAt: new Date() });
    return this.toRecord(found);
  }

  delete(shopId: string, id: string): Promise<boolean> {
    const before = this.jobs.length;
    this.jobs = this.jobs.filter((job) => !(job.shopId === shopId && job.id === id));
    return Promise.resolve(this.jobs.length < before);
  }

  addStage(shopId: string, jobId: string, stage: RepairStageInput): Promise<boolean> {
    const job = this.find(shopId, jobId);
    job?.stages.push(this.newStage(stage, job.stages.length));
    return Promise.resolve(job !== undefined);
  }

  updateStage(
    shopId: string,
    jobId: string,
    stageId: string,
    changes: RepairStageChanges
  ): Promise<boolean> {
    const stage = this.find(shopId, jobId)?.stages.find((existing) => existing.id === stageId);
    if (stage) {
      Object.assign(stage, changes);
    }
    return Promise.resolve(stage !== undefined);
  }

  deleteStage(shopId: string, jobId: string, stageId: string): Promise<boolean> {
    const job = this.find(shopId, jobId);
    const before = job?.stages.length ?? 0;
    if (job) {
      job.stages = job.stages
        .filter((stage) => stage.id !== stageId)
        .map((stage, position) => ({ ...stage, position }));
    }
    return Promise.resolve((job?.stages.length ?? 0) < before);
  }

  reorderStages(shopId: string, jobId: string, stageIds: readonly string[]): Promise<void> {
    this.find(shopId, jobId)?.stages.forEach((stage) => {
      stage.position = stageIds.indexOf(stage.id);
    });
    return Promise.resolve();
  }

  isOrderLinked(shopId: string, serviceOrderId: string): Promise<boolean> {
    return Promise.resolve(
      this.jobs.some(
        (job) =>
          job.shopId === shopId &&
          job.stages.some((stage) => stage.serviceOrderId === serviceOrderId)
      )
    );
  }

  /** A deleted order reads as none, the way the SetNull foreign key frees its stage. */
  private async toRecord({ shopId, stages, ...job }: StoredJob): Promise<RepairJobRecord> {
    const sorted = [...stages].sort((first, second) => first.position - second.position);
    return {
      ...job,
      stages: await Promise.all(
        sorted.map(async ({ serviceOrderId, ...stage }) => ({
          ...stage,
          order: serviceOrderId ? await this.findOrder(shopId, serviceOrderId) : null,
        }))
      ),
    };
  }

  private newStage(stage: RepairStageInput, position: number): StoredStage {
    return {
      ...stage,
      id: `stage-${String(this.nextId++)}`,
      position,
      isSkipped: false,
      serviceOrderId: null,
    };
  }

  private find(shopId: string, id: string): StoredJob | undefined {
    return this.jobs.find((job) => job.shopId === shopId && job.id === id);
  }
}
