import {
  planCatalogImport,
  type CatalogImportResult,
  type CatalogMakeQuery,
  type CatalogModelQuery,
  type VehicleCatalogEntry,
} from '../../domain/vehicle-catalog.js';
import type { Prisma, PrismaClient } from '../../generated/prisma/client.js';

import type { VehicleCatalogRepository } from './vehicle-catalog.repository.js';

export class VehicleCatalogPrismaRepository implements VehicleCatalogRepository {
  constructor(private readonly database: PrismaClient) {}

  async findMakes({ vehicleType, search, limit }: CatalogMakeQuery): Promise<string[]> {
    const where: Prisma.VehicleMakeWhereInput = {};
    if (vehicleType) {
      where.vehicleTypes = { has: vehicleType };
    }
    if (search) {
      where.name = { contains: search, mode: 'insensitive' };
    }
    const rows = await this.database.vehicleMake.findMany({
      where,
      select: { name: true },
      orderBy: { name: 'asc' },
      take: limit,
    });
    return rows.map((row) => row.name);
  }

  async findModels({ make, vehicleType, search, limit }: CatalogModelQuery): Promise<string[]> {
    const where: Prisma.VehicleModelWhereInput = {
      make: { name: { equals: make, mode: 'insensitive' } },
    };
    if (vehicleType) {
      where.vehicleType = vehicleType;
    }
    if (search) {
      where.name = { contains: search, mode: 'insensitive' };
    }
    const rows = await this.database.vehicleModel.findMany({
      where,
      select: { name: true },
      orderBy: { name: 'asc' },
      take: limit,
    });
    return rows.map((row) => row.name);
  }

  /**
   * A handful of queries whatever the list size: one read, bulk inserts and an update per
   * make that gains a type. Cheap enough to run on every start.
   */
  async addEntries(entries: readonly VehicleCatalogEntry[]): Promise<CatalogImportResult> {
    const existing = await this.database.vehicleMake.findMany({
      select: { name: true, vehicleTypes: true, models: { select: { name: true } } },
    });
    const plan = planCatalogImport(
      existing.map((make) => ({
        name: make.name,
        vehicleTypes: make.vehicleTypes,
        modelNames: make.models.map((model) => model.name),
      })),
      entries
    );

    // skipDuplicates: two API instances starting together may import at the same time.
    const { count: makesAdded } = await this.database.vehicleMake.createMany({
      data: plan.newMakes,
      skipDuplicates: true,
    });
    for (const { name, vehicleTypes } of plan.makeTypeUpdates) {
      await this.database.vehicleMake.update({ where: { name }, data: { vehicleTypes } });
    }

    if (plan.newModels.length === 0) {
      return { makesAdded, modelsAdded: 0 };
    }
    const makeIds = new Map(
      (
        await this.database.vehicleMake.findMany({
          where: { name: { in: [...new Set(plan.newModels.map((model) => model.make))] } },
          select: { id: true, name: true },
        })
      ).map((make) => [make.name, make.id])
    );
    const { count: modelsAdded } = await this.database.vehicleModel.createMany({
      data: plan.newModels.flatMap(({ make, name, vehicleType }) => {
        const makeId = makeIds.get(make);
        return makeId ? [{ makeId, name, vehicleType }] : [];
      }),
      skipDuplicates: true,
    });
    return { makesAdded, modelsAdded };
  }
}
