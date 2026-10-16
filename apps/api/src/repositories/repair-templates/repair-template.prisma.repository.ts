import type { Page, PageQuery } from '../../domain/pagination.js';
import type { RepairTemplate, RepairTemplateInput } from '../../domain/repair-template.js';
import type { Prisma, PrismaClient } from '../../generated/prisma/client.js';

import type { RepairTemplateRepository } from './repair-template.repository.js';

const withStages = { stages: { orderBy: { position: 'asc' } } } as const;

type TemplateRow = Prisma.RepairTemplateGetPayload<{ include: typeof withStages }>;

export class RepairTemplatePrismaRepository implements RepairTemplateRepository {
  constructor(private readonly database: PrismaClient) {}

  async list(shopId: string, { page, pageSize, search }: PageQuery): Promise<Page<RepairTemplate>> {
    const where: Prisma.RepairTemplateWhereInput = { shopId };
    if (search) {
      const contains = { contains: search, mode: 'insensitive' as const };
      where.OR = [{ name: contains }, { stages: { some: { title: contains } } }];
    }
    const [rows, total] = await this.database.$transaction([
      this.database.repairTemplate.findMany({
        where,
        include: withStages,
        orderBy: { name: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.database.repairTemplate.count({ where }),
    ]);
    return { data: rows.map(toRepairTemplate), total, page, pageSize };
  }

  async findById(shopId: string, id: string): Promise<RepairTemplate | null> {
    const row = await this.database.repairTemplate.findFirst({
      where: { id, shopId },
      include: withStages,
    });
    return row ? toRepairTemplate(row) : null;
  }

  async isNameTaken(shopId: string, name: string, exceptId?: string): Promise<boolean> {
    const count = await this.database.repairTemplate.count({
      where: {
        shopId,
        name: { equals: name, mode: 'insensitive' },
        ...(exceptId ? { id: { not: exceptId } } : {}),
      },
    });
    return count > 0;
  }

  async create(shopId: string, { stages, ...input }: RepairTemplateInput): Promise<RepairTemplate> {
    const row = await this.database.repairTemplate.create({
      data: { ...input, shopId, stages: { create: toStageRows(shopId, stages) } },
      include: withStages,
    });
    return toRepairTemplate(row);
  }

  async update(
    shopId: string,
    id: string,
    { stages, ...input }: RepairTemplateInput
  ): Promise<RepairTemplate | null> {
    const updated = await this.database.$transaction(async (transaction) => {
      // updateMany scopes by shop; a plain update by id alone could touch another shop's row.
      const { count } = await transaction.repairTemplate.updateMany({
        where: { id, shopId },
        data: input,
      });
      if (count === 0) {
        return false;
      }
      await transaction.repairTemplateStage.deleteMany({ where: { repairTemplateId: id } });
      await transaction.repairTemplateStage.createMany({
        data: toStageRows(shopId, stages).map((stage) => ({ ...stage, repairTemplateId: id })),
      });
      return true;
    });
    return updated ? this.findById(shopId, id) : null;
  }

  async delete(shopId: string, id: string): Promise<boolean> {
    const { count } = await this.database.repairTemplate.deleteMany({ where: { id, shopId } });
    return count > 0;
  }
}

function toStageRows(shopId: string, stages: RepairTemplateInput['stages']) {
  return stages.map((stage, position) => ({ ...stage, shopId, position }));
}

function toRepairTemplate({ shopId: _shopId, stages, ...row }: TemplateRow): RepairTemplate {
  return {
    ...row,
    stages: stages.map((stage) => ({
      title: stage.title,
      customerNote: stage.customerNote,
      isExternal: stage.isExternal,
      estimatedAmount: stage.estimatedAmount?.toNumber() ?? null,
    })),
  };
}
