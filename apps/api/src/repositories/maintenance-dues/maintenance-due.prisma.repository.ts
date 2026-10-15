import type {
  CalendarDate,
  MaintenanceDueInput,
  MaintenanceDueRecord,
} from '../../domain/maintenance.js';
import type { Prisma, PrismaClient } from '../../generated/prisma/client.js';

import type { MaintenanceDueRepository } from './maintenance-due.repository.js';

const include = {
  vehicle: {
    select: {
      id: true,
      make: true,
      model: true,
      plate: true,
      usageUnit: true,
      currentOdometer: true,
      customer: { select: { id: true, name: true, phone: true, notifyOptIn: true } },
    },
  },
  serviceType: { select: { id: true, name: true } },
} as const;

type MaintenanceDueRow = Prisma.MaintenanceDueGetPayload<{ include: typeof include }>;

export class MaintenanceDuePrismaRepository implements MaintenanceDueRepository {
  constructor(private readonly database: PrismaClient) {}

  async list(
    shopId: string,
    { vehicleId }: { vehicleId?: string | undefined }
  ): Promise<MaintenanceDueRecord[]> {
    const rows = await this.database.maintenanceDue.findMany({
      where: { shopId, ...(vehicleId ? { vehicleId } : {}) },
      include,
    });
    return rows.map(toMaintenanceDue);
  }

  async findById(shopId: string, id: string): Promise<MaintenanceDueRecord | null> {
    const row = await this.database.maintenanceDue.findFirst({ where: { id, shopId }, include });
    return row ? toMaintenanceDue(row) : null;
  }

  async upsert(shopId: string, input: MaintenanceDueInput): Promise<void> {
    const data = {
      ruleId: input.ruleId,
      lastDoneAt: input.lastDoneAt,
      lastDoneOdometer: input.lastDoneOdometer,
      dueOdometer: input.dueOdometer,
      dueDate: toDbDate(input.dueDate),
      snoozedUntil: null,
    };
    await this.database.maintenanceDue.upsert({
      where: {
        vehicleId_serviceTypeId: {
          vehicleId: input.vehicleId,
          serviceTypeId: input.serviceTypeId,
        },
      },
      create: { ...data, shopId, vehicleId: input.vehicleId, serviceTypeId: input.serviceTypeId },
      update: data,
    });
  }

  async setSnooze(shopId: string, id: string, until: CalendarDate | null): Promise<boolean> {
    const { count } = await this.database.maintenanceDue.updateMany({
      where: { id, shopId },
      data: { snoozedUntil: toDbDate(until) },
    });
    return count > 0;
  }

  async delete(shopId: string, id: string): Promise<boolean> {
    const { count } = await this.database.maintenanceDue.deleteMany({ where: { id, shopId } });
    return count > 0;
  }
}

/** DATE columns come back as midnight UTC. */
function toDbDate(date: CalendarDate | null): Date | null {
  return date === null ? null : new Date(`${date}T00:00:00.000Z`);
}

function fromDbDate(date: Date | null): CalendarDate | null {
  return date === null ? null : date.toISOString().slice(0, 10);
}

function toMaintenanceDue({
  vehicle: { customer, ...vehicle },
  ...row
}: MaintenanceDueRow): MaintenanceDueRecord {
  return {
    id: row.id,
    vehicle,
    customer,
    serviceType: row.serviceType,
    ruleId: row.ruleId,
    lastDoneAt: row.lastDoneAt,
    lastDoneOdometer: row.lastDoneOdometer,
    dueOdometer: row.dueOdometer,
    dueDate: fromDbDate(row.dueDate),
    snoozedUntil: fromDbDate(row.snoozedUntil),
  };
}
