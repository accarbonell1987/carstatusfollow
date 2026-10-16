import type { Page, PageQuery } from '../../domain/pagination.js';
import type { RepairTemplate, RepairTemplateInput } from '../../domain/repair-template.js';

import type { RepairTemplateRepository } from './repair-template.repository.js';

interface StoredRepairTemplate extends RepairTemplate {
  shopId: string;
}

/** In-memory implementation for tests. */
export class RepairTemplateInMemoryRepository implements RepairTemplateRepository {
  templates: StoredRepairTemplate[] = [];
  private nextId = 1;

  list(shopId: string, { page, pageSize, search }: PageQuery): Promise<Page<RepairTemplate>> {
    const needle = search?.toLowerCase();
    const matches = this.templates
      .filter((template) => template.shopId === shopId)
      .filter(
        (template) =>
          !needle ||
          [template.name, ...template.stages.map((stage) => stage.title)].some((value) =>
            value.toLowerCase().includes(needle)
          )
      )
      .sort((first, second) => first.name.localeCompare(second.name));
    const data = matches.slice((page - 1) * pageSize, page * pageSize).map(toRepairTemplate);
    return Promise.resolve({ data, total: matches.length, page, pageSize });
  }

  findById(shopId: string, id: string): Promise<RepairTemplate | null> {
    const found = this.find(shopId, id);
    return Promise.resolve(found ? toRepairTemplate(found) : null);
  }

  isNameTaken(shopId: string, name: string, exceptId?: string): Promise<boolean> {
    return Promise.resolve(
      this.templates.some(
        (template) =>
          template.shopId === shopId &&
          template.id !== exceptId &&
          template.name.toLowerCase() === name.toLowerCase()
      )
    );
  }

  create(shopId: string, input: RepairTemplateInput): Promise<RepairTemplate> {
    const now = new Date();
    const template: StoredRepairTemplate = {
      ...input,
      stages: input.stages.map((stage) => ({ ...stage })),
      id: `repair-template-${String(this.nextId++)}`,
      shopId,
      createdAt: now,
      updatedAt: now,
    };
    this.templates.push(template);
    return Promise.resolve(toRepairTemplate(template));
  }

  update(shopId: string, id: string, input: RepairTemplateInput): Promise<RepairTemplate | null> {
    const found = this.find(shopId, id);
    if (!found) {
      return Promise.resolve(null);
    }
    Object.assign(found, input, {
      stages: input.stages.map((stage) => ({ ...stage })),
      updatedAt: new Date(),
    });
    return Promise.resolve(toRepairTemplate(found));
  }

  delete(shopId: string, id: string): Promise<boolean> {
    const before = this.templates.length;
    this.templates = this.templates.filter(
      (template) => !(template.shopId === shopId && template.id === id)
    );
    return Promise.resolve(this.templates.length < before);
  }

  private find(shopId: string, id: string): StoredRepairTemplate | undefined {
    return this.templates.find((template) => template.shopId === shopId && template.id === id);
  }
}

function toRepairTemplate({ shopId: _shopId, ...template }: StoredRepairTemplate): RepairTemplate {
  return { ...template, stages: template.stages.map((stage) => ({ ...stage })) };
}
