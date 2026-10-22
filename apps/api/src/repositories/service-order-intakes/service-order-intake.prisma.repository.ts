import {
  normalizeWarningLights,
  type IntakeDetails,
  type ServiceOrderIntake,
} from '../../domain/service-order-intake.js';
import type { PrismaClient } from '../../generated/prisma/client.js';

import type { ServiceOrderIntakeRepository } from './service-order-intake.repository.js';

const intakeInclude = { updatedBy: { select: { id: true, name: true } } } as const;

export class ServiceOrderIntakePrismaRepository implements ServiceOrderIntakeRepository {
  constructor(private readonly database: PrismaClient) {}

  async find(shopId: string, serviceOrderId: string): Promise<ServiceOrderIntake | null> {
    const row = await this.database.serviceOrderIntake.findFirst({
      where: { shopId, serviceOrderId },
      include: intakeInclude,
    });
    return row ? toIntake(row) : null;
  }

  async findForOrders(
    shopId: string,
    serviceOrderIds: readonly string[]
  ): Promise<Map<string, ServiceOrderIntake>> {
    const rows = await this.database.serviceOrderIntake.findMany({
      where: { shopId, serviceOrderId: { in: [...serviceOrderIds] } },
      include: intakeInclude,
    });
    return new Map(rows.map((row) => [row.serviceOrderId, toIntake(row)]));
  }

  async save(
    shopId: string,
    serviceOrderId: string,
    details: IntakeDetails,
    updatedById: string | null
  ): Promise<ServiceOrderIntake> {
    const data = { ...details, updatedById };
    const row = await this.database.serviceOrderIntake.upsert({
      where: { serviceOrderId },
      create: { ...data, shopId, serviceOrderId },
      update: data,
      include: intakeInclude,
    });
    return toIntake(row);
  }
}

function toIntake(row: {
  fuelLevel: IntakeDetails['fuelLevel'];
  priorDamage: string | null;
  belongings: string | null;
  warningLights: string[];
  observations: string | null;
  transcript: string | null;
  source: IntakeDetails['source'];
  updatedBy: { id: string; name: string } | null;
  updatedAt: Date;
}): ServiceOrderIntake {
  return {
    fuelLevel: row.fuelLevel,
    priorDamage: row.priorDamage,
    belongings: row.belongings,
    warningLights: normalizeWarningLights(row.warningLights),
    observations: row.observations,
    transcript: row.transcript,
    source: row.source,
    updatedBy: row.updatedBy,
    updatedAt: row.updatedAt,
  };
}
