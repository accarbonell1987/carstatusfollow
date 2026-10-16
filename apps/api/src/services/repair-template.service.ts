import type { Page, PageQuery } from '../domain/pagination.js';
import { MAX_REPAIR_STAGES } from '../domain/repair-job.js';
import type {
  RepairTemplate,
  RepairTemplateInput,
  RepairTemplateStage,
} from '../domain/repair-template.js';
import {
  LastRepairStageError,
  NotFoundError,
  RepairStageLimitReachedError,
  RepairTemplateNameTakenError,
} from '../errors.js';
import { blankToNull, requiredText } from '../lib/text.js';
import type { RepairTemplateRepository } from '../repositories/repair-templates/index.js';

/** A template stage as people write it; text is trimmed and blanks become null. */
export interface RepairTemplateStageRequest {
  title: string;
  customerNote?: string | null | undefined;
  isExternal?: boolean | undefined;
  estimatedAmount?: number | null | undefined;
}

export interface RepairTemplateRequest {
  name: string;
  summary?: string | null | undefined;
  stages: RepairTemplateStageRequest[];
}

export class RepairTemplateService {
  constructor(private readonly repository: RepairTemplateRepository) {}

  list(shopId: string, query: PageQuery): Promise<Page<RepairTemplate>> {
    return this.repository.list(shopId, query);
  }

  async get(shopId: string, id: string): Promise<RepairTemplate> {
    const template = await this.repository.findById(shopId, id);
    if (!template) {
      throw new NotFoundError('RepairTemplate', id);
    }
    return template;
  }

  async create(shopId: string, request: RepairTemplateRequest): Promise<RepairTemplate> {
    const input = toTemplateInput(request);
    await this.assertNameFree(shopId, input.name);
    return this.repository.create(shopId, input);
  }

  /** Omitted fields keep their value; stages, when sent, replace the whole list. */
  async update(
    shopId: string,
    id: string,
    changes: Partial<RepairTemplateRequest>
  ): Promise<RepairTemplate> {
    const { name, summary, stages } = await this.get(shopId, id);
    const input = toTemplateInput({ name, summary, stages, ...changes });
    await this.assertNameFree(shopId, input.name, id);
    const updated = await this.repository.update(shopId, id, input);
    if (!updated) {
      throw new NotFoundError('RepairTemplate', id);
    }
    return updated;
  }

  /** Repairs opened from it keep their stages: they were copied. */
  async delete(shopId: string, id: string): Promise<void> {
    if (!(await this.repository.delete(shopId, id))) {
      throw new NotFoundError('RepairTemplate', id);
    }
  }

  private async assertNameFree(shopId: string, name: string, exceptId?: string): Promise<void> {
    if (await this.repository.isNameTaken(shopId, name, exceptId)) {
      throw new RepairTemplateNameTakenError(name);
    }
  }
}

function toTemplateInput(request: RepairTemplateRequest): RepairTemplateInput {
  if (request.stages.length === 0) {
    throw new LastRepairStageError();
  }
  if (request.stages.length > MAX_REPAIR_STAGES) {
    throw new RepairStageLimitReachedError(MAX_REPAIR_STAGES);
  }
  return {
    name: requiredText(request.name, 'A repair template needs a name'),
    summary: blankToNull(request.summary),
    stages: request.stages.map(toTemplateStage),
  };
}

function toTemplateStage(request: RepairTemplateStageRequest): RepairTemplateStage {
  return {
    title: requiredText(request.title, 'A stage needs a title'),
    customerNote: blankToNull(request.customerNote),
    isExternal: request.isExternal ?? false,
    estimatedAmount: request.estimatedAmount ?? null,
  };
}
