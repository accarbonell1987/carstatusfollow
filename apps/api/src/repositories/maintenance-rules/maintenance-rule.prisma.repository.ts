import type { MaintenanceRule, MaintenanceRuleInput } from '../../domain/maintenance.js';
import type { VehicleType } from '../../domain/vehicle.js';
import type { Prisma, PrismaClient } from '../../generated/prisma/client.js';

import type { MaintenanceRuleRepository } from './maintenance-rule.repository.js';

const include = { serviceType: { select: { id: true, name: true } } } as const;

type MaintenanceRuleRow = Prisma.MaintenanceRuleGetPayload<{ include: typeof include }>;

const orderBy: Prisma.MaintenanceRuleOrderByWithRelationInput[] = [
  { serviceType: { name: 'asc' } },
  { vehicleType: { sort: 'asc', nulls: 'first' } },
];

export class MaintenanceRulePrismaRepository implements MaintenanceRuleRepository {
  constructor(private readonly database: PrismaClient) {}

  async list(shopId: string): Promise<MaintenanceRule[]> {
    const rows = await this.database.maintenanceRule.findMany({
      where: { shopId, vehicleId: null },
      include,
      orderBy,
    });
    return rows.map(toMaintenanceRule);
  }

  async listForVehicle(
    shopId: string,
    vehicleId: string,
    serviceTypeIds?: readonly string[]  
  ): Promise<MaintenanceRule[]> {
    const rows = await this.database.maintenanceRule.findMany({
      where: {
        shopId,
        OR: [{ vehicleId: null }, { vehicleId }],
        ...(serviceTypeIds ? { serviceTypeId: { in: [...serviceTypeIds] } } : {}),
      },
      include,
      orderBy,
    });
    return rows.map(toMaintenanceRule);
  }

  async findById(shopId: string, id: string): Promise<MaintenanceRule | null> {
    const row = await this.database.maintenanceRule.findFirst({ where: { id, shopId }, include });
    return row ? toMaintenanceRule(row) : null;
  }

  async isScopeTaken(
    shopId: string,
    {
      serviceTypeId,
      vehicleType,
      vehicleId,
    }: { serviceTypeId: string; vehicleType: VehicleType | null; vehicleId: string | null },
    exceptId?: string
  ): Promise<boolean> {
    const count = await this.database.maintenanceRule.count({
      where: {
        shopId,
        serviceTypeId,
        vehicleType,
        vehicleId,
        ...(exceptId ? { id: { not: exceptId } } : {}),
      },
    });
    return count > 0;
  }

  async create(shopId: string, input: MaintenanceRuleInput): Promise<MaintenanceRule> {
    return toMaintenanceRule(
      await this.database.maintenanceRule.create({ data: { ...input, shopId }, include })
    );
  }

  async update(
    shopId: string,
    id: string,
    input: MaintenanceRuleInput
  ): Promise<MaintenanceRule | null> {
    // updateMany scopes by shop; a plain update by id alone could touch another shop's row.
    const { count } = await this.database.maintenanceRule.updateMany({
      where: { id, shopId },
      data: input,
    });
    return count === 0 ? null : this.findById(shopId, id);
  }

  async delete(shopId: string, id: string): Promise<boolean> {
    const { count } = await this.database.maintenanceRule.deleteMany({ where: { id, shopId } });
    return count > 0;
  }
}

function toMaintenanceRule({
  shopId: _shopId,
  serviceTypeId: _serviceTypeId,
  ...row
}: MaintenanceRuleRow): MaintenanceRule {
  return row;
}
