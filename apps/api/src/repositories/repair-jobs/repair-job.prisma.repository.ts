import type { CalendarDate } from '../../domain/maintenance.js';
import type { Page, PageQuery } from '../../domain/pagination.js';
import {
  DONE_ORDER_STATUSES,
  OPEN_ORDER_STATUSES,
  type NewRepairJob,
  type RepairJobChanges,
  type RepairJobQuery,
  type RepairJobRecord,
  type RepairStageChanges,
  type RepairStageInput,
} from '../../domain/repair-job.js';
import { roundMoney } from '../../domain/service-order.js';
import { normalizePlate } from '../../domain/vehicle.js';
import type { Prisma, PrismaClient } from '../../generated/prisma/client.js';

import type { RepairJobRepository } from './repair-job.repository.js';

const withStages = {
  vehicle: { select: { id: true, make: true, model: true, plate: true } },
  customer: { select: { id: true, name: true, phone: true } },
  stages: {
    orderBy: { position: 'asc' },
    include: {
      serviceOrder: {
        select: {
          id: true,
          number: true,
          status: true,
          total: true,
          openedAt: true,
          finishedAt: true,
          items: { select: { kind: true, lineTotal: true } },
        },
      },
    },
  },
} as const;

type JobRow = Prisma.RepairJobGetPayload<{ include: typeof withStages }>;

// The same rules as stageStateOf in the domain, written as filters so lists page in the database.
const closedStage: Prisma.RepairStageWhereInput = {
  OR: [
    { isSkipped: true },
    { serviceOrder: { is: { status: { in: [...DONE_ORDER_STATUSES, 'cancelled'] } } } },
  ],
};
const openStage: Prisma.RepairStageWhereInput = {
  isSkipped: false,
  OR: [
    { serviceOrderId: null },
    { serviceOrder: { is: { status: { in: [...OPEN_ORDER_STATUSES] } } } },
  ],
};
const unfinished: Prisma.RepairJobWhereInput = {
  OR: [{ stages: { none: {} } }, { stages: { some: openStage } }],
};

function statusFilter(status: NonNullable<RepairJobQuery['status']>): Prisma.RepairJobWhereInput {
  switch (status) {
    case 'cancelled':
      return { cancelledAt: { not: null } };
    case 'finished':
      return { cancelledAt: null, stages: { some: {}, every: closedStage } };
    case 'on_hold':
      return { cancelledAt: null, holdReason: { not: null }, AND: [unfinished] };
    case 'active':
      return { cancelledAt: null, holdReason: null, AND: [unfinished] };
    case 'open':
      return { cancelledAt: null, AND: [unfinished] };
  }
}

export class RepairJobPrismaRepository implements RepairJobRepository {
  constructor(private readonly database: PrismaClient) {}

  async list(
    shopId: string,
    { page, pageSize, search, status, vehicleId, serviceOrderId }: PageQuery & RepairJobQuery
  ): Promise<Page<RepairJobRecord>> {
    const filters: Prisma.RepairJobWhereInput[] = [{ shopId }];
    if (status) {
      filters.push(statusFilter(status));
    }
    if (vehicleId) {
      filters.push({ vehicleId });
    }
    if (serviceOrderId) {
      filters.push({ stages: { some: { serviceOrderId } } });
    }
    if (search) {
      const contains = { contains: search, mode: 'insensitive' as const };
      const number = Number(search.replace(/^#/, ''));
      filters.push({
        OR: [
          ...(Number.isInteger(number) && number > 0 ? [{ number }] : []),
          { title: contains },
          { vehicle: { plate: { contains: normalizePlate(search) } } },
          { vehicle: { make: contains } },
          { vehicle: { model: contains } },
          { customer: { name: contains } },
        ],
      });
    }
    const where: Prisma.RepairJobWhereInput = { AND: filters };
    const [rows, total] = await this.database.$transaction([
      this.database.repairJob.findMany({
        where,
        include: withStages,
        orderBy: { number: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.database.repairJob.count({ where }),
    ]);
    return { data: rows.map(toRecord), total, page, pageSize };
  }

  async findById(shopId: string, id: string): Promise<RepairJobRecord | null> {
    const row = await this.database.repairJob.findFirst({
      where: { id, shopId },
      include: withStages,
    });
    return row ? toRecord(row) : null;
  }

  async create(shopId: string, { stages, ...input }: NewRepairJob): Promise<RepairJobRecord> {
    const row = await this.database.$transaction(async (transaction) => {
      // The increment locks the shop row, so two repairs opened at once get different numbers.
      const { repairJobCounter } = await transaction.shop.update({
        where: { id: shopId },
        data: { repairJobCounter: { increment: 1 } },
        select: { repairJobCounter: true },
      });
      return transaction.repairJob.create({
        data: {
          ...input,
          estimatedEndDate: toDbDate(input.estimatedEndDate),
          shopId,
          number: repairJobCounter,
          stages: {
            create: stages.map((stage, position) => ({
              ...toStageData(stage),
              shopId,
              position,
            })),
          },
        },
        include: withStages,
      });
    });
    return toRecord(row);
  }

  async update(
    shopId: string,
    id: string,
    { estimatedEndDate, ...changes }: RepairJobChanges
  ): Promise<RepairJobRecord | null> {
    // updateMany scopes by shop; a plain update by id alone could touch another shop's row.
    const { count } = await this.database.repairJob.updateMany({
      where: { id, shopId },
      data: {
        ...changes,
        ...(estimatedEndDate === undefined ? {} : { estimatedEndDate: toDbDate(estimatedEndDate) }),
      },
    });
    return count === 0 ? null : this.findById(shopId, id);
  }

  async delete(shopId: string, id: string): Promise<boolean> {
    const { count } = await this.database.repairJob.deleteMany({ where: { id, shopId } });
    return count > 0;
  }

  async addStage(shopId: string, jobId: string, stage: RepairStageInput): Promise<boolean> {
    const job = await this.database.repairJob.findFirst({
      where: { id: jobId, shopId },
      select: { id: true, _count: { select: { stages: true } } },
    });
    if (!job) {
      return false;
    }
    await this.database.repairStage.create({
      data: { ...toStageData(stage), shopId, repairJobId: jobId, position: job._count.stages },
    });
    return true;
  }

  async updateStage(
    shopId: string,
    jobId: string,
    stageId: string,
    { estimatedEndDate, ...changes }: RepairStageChanges
  ): Promise<boolean> {
    const { count } = await this.database.repairStage.updateMany({
      where: { id: stageId, repairJobId: jobId, shopId },
      data: {
        ...changes,
        ...(estimatedEndDate === undefined ? {} : { estimatedEndDate: toDbDate(estimatedEndDate) }),
      },
    });
    return count > 0;
  }

  async deleteStage(shopId: string, jobId: string, stageId: string): Promise<boolean> {
    return this.database.$transaction(async (transaction) => {
      const stage = await transaction.repairStage.findFirst({
        where: { id: stageId, repairJobId: jobId, shopId },
        select: { position: true },
      });
      if (!stage) {
        return false;
      }
      await transaction.repairStage.delete({ where: { id: stageId } });
      await transaction.repairStage.updateMany({
        where: { repairJobId: jobId, position: { gt: stage.position } },
        data: { position: { decrement: 1 } },
      });
      return true;
    });
  }

  async reorderStages(shopId: string, jobId: string, stageIds: readonly string[]): Promise<void> {
    await this.database.$transaction(
      stageIds.map((id, position) =>
        this.database.repairStage.updateMany({
          where: { id, repairJobId: jobId, shopId },
          data: { position },
        })
      )
    );
  }

  async isOrderLinked(shopId: string, serviceOrderId: string): Promise<boolean> {
    return (await this.database.repairStage.count({ where: { shopId, serviceOrderId } })) > 0;
  }
}

function toStageData({ estimatedEndDate, ...stage }: RepairStageInput) {
  return { ...stage, estimatedEndDate: toDbDate(estimatedEndDate) };
}

/** DATE columns come back as midnight UTC. */
function toDbDate(date: CalendarDate | null): Date | null {
  return date === null ? null : new Date(`${date}T00:00:00.000Z`);
}

function fromDbDate(date: Date | null): CalendarDate | null {
  return date === null ? null : date.toISOString().slice(0, 10);
}

function toRecord(row: JobRow): RepairJobRecord {
  return {
    id: row.id,
    number: row.number,
    vehicle: row.vehicle,
    customer: row.customer,
    title: row.title,
    summary: row.summary,
    estimatedEndDate: fromDbDate(row.estimatedEndDate),
    areCostsVisible: row.areCostsVisible,
    holdReason: row.holdReason,
    cancelledAt: row.cancelledAt,
    startedAt: row.startedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    stages: row.stages.map((stage) => ({
      id: stage.id,
      position: stage.position,
      title: stage.title,
      customerNote: stage.customerNote,
      isExternal: stage.isExternal,
      estimatedAmount: stage.estimatedAmount?.toNumber() ?? null,
      estimatedEndDate: fromDbDate(stage.estimatedEndDate),
      isSkipped: stage.isSkipped,
      order: stage.serviceOrder
        ? {
            id: stage.serviceOrder.id,
            number: stage.serviceOrder.number,
            status: stage.serviceOrder.status,
            total: stage.serviceOrder.total.toNumber(),
            laborTotal: sumOf(stage.serviceOrder.items, 'labor'),
            partsTotal: sumOf(stage.serviceOrder.items, 'part'),
            openedAt: stage.serviceOrder.openedAt,
            finishedAt: stage.serviceOrder.finishedAt,
          }
        : null,
    })),
  };
}

function sumOf(
  items: readonly { kind: 'labor' | 'part'; lineTotal: Prisma.Decimal }[],
  kind: 'labor' | 'part'
): number {
  return roundMoney(
    items
      .filter((item) => item.kind === kind)
      .reduce((sum, item) => sum + item.lineTotal.toNumber(), 0)
  );
}
