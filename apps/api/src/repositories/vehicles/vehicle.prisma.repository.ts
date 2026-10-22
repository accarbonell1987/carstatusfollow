import type { Page, PageQuery } from '../../domain/pagination.js';
import type { CatalogMakeQuery, CatalogModelQuery } from '../../domain/vehicle-catalog.js';
import {
  normalizePlate,
  type Vehicle,
  type VehicleInput,
  type VehicleQuery,
} from '../../domain/vehicle.js';
import type { Prisma, PrismaClient } from '../../generated/prisma/client.js';

import type { VehicleRepository } from './vehicle.repository.js';

const withOwner = { customer: { select: { id: true, name: true, phone: true } } } as const;

type VehicleRow = Prisma.VehicleGetPayload<{ include: typeof withOwner }>;

export class VehiclePrismaRepository implements VehicleRepository {
  constructor(private readonly database: PrismaClient) {}

  async list(
    shopId: string,
    {
      page,
      pageSize,
      search,
      customerId,
      type,
      yearMin,
      yearMax,
      odometerMin,
      odometerMax,
      visitedSince,
    }: PageQuery & VehicleQuery
  ): Promise<Page<Vehicle>> {
    const where: Prisma.VehicleWhereInput = { shopId };
    if (customerId) {
      where.customerId = customerId;
    }
    if (type) {
      where.type = type;
    }
    if (yearMin !== undefined || yearMax !== undefined) {
      where.year = rangeOf(yearMin, yearMax);
    }
    if (odometerMin !== undefined || odometerMax !== undefined) {
      where.currentOdometer = rangeOf(odometerMin, odometerMax);
    }
    if (visitedSince) {
      where.serviceOrders = { some: { openedAt: { gte: visitedSince } } };
    }
    if (search) {
      const contains = { contains: search, mode: 'insensitive' as const };
      where.OR = [
        { plate: { contains: normalizePlate(search) } },
        { vin: contains },
        { make: contains },
        { model: contains },
        { customer: { name: contains } },
      ];
    }
    const [rows, total] = await this.database.$transaction([
      this.database.vehicle.findMany({
        where,
        include: withOwner,
        orderBy: [{ make: 'asc' }, { model: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.database.vehicle.count({ where }),
    ]);
    return { data: rows.map(toVehicle), total, page, pageSize };
  }

  async findById(shopId: string, id: string): Promise<Vehicle | null> {
    const row = await this.database.vehicle.findFirst({
      where: { id, shopId },
      include: withOwner,
    });
    return row ? toVehicle(row) : null;
  }

  async findTakenIdentifier(
    shopId: string,
    { plate, vin }: { plate: string | null; vin: string | null },
    exceptId?: string
  ): Promise<'plate' | 'vin' | null> {
    const exclude = exceptId ? { id: { not: exceptId } } : {};
    if (
      plate &&
      (await this.database.vehicle.count({ where: { shopId, plate, ...exclude } })) > 0
    ) {
      return 'plate';
    }
    if (vin && (await this.database.vehicle.count({ where: { shopId, vin, ...exclude } })) > 0) {
      return 'vin';
    }
    return null;
  }

  async create(shopId: string, input: VehicleInput): Promise<Vehicle> {
    const row = await this.database.vehicle.create({
      data: { ...input, shopId },
      include: withOwner,
    });
    return toVehicle(row);
  }

  async update(shopId: string, id: string, input: VehicleInput): Promise<Vehicle | null> {
    // updateMany scopes by shop; a plain update by id alone could touch another shop's row.
    const { count } = await this.database.vehicle.updateMany({
      where: { id, shopId },
      data: input,
    });
    return count === 0 ? null : this.findById(shopId, id);
  }

  async delete(shopId: string, id: string): Promise<boolean> {
    const { count } = await this.database.vehicle.deleteMany({ where: { id, shopId } });
    return count > 0;
  }
  async recordOdometer(shopId: string, id: string, reading: number): Promise<void> {
    await this.database.vehicle.updateMany({
      where: { id, shopId, currentOdometer: { lt: reading } },
      data: { currentOdometer: reading },
    });
  }

  async findUsedMakes(
    shopId: string,
    { vehicleType, search, limit }: CatalogMakeQuery
  ): Promise<string[]> {
    const rows = await this.database.vehicle.findMany({
      where: {
        shopId,
        ...(vehicleType ? { type: vehicleType } : {}),
        ...(search ? { make: { contains: search, mode: 'insensitive' as const } } : {}),
      },
      distinct: ['make'],
      select: { make: true },
      orderBy: { make: 'asc' },
      take: limit,
    });
    return rows.map((row) => row.make);
  }

  async findUsedModels(
    shopId: string,
    { make, vehicleType, search, limit }: CatalogModelQuery
  ): Promise<string[]> {
    const rows = await this.database.vehicle.findMany({
      where: {
        shopId,
        make: { equals: make, mode: 'insensitive' },
        ...(vehicleType ? { type: vehicleType } : {}),
        ...(search ? { model: { contains: search, mode: 'insensitive' as const } } : {}),
      },
      distinct: ['model'],
      select: { model: true },
      orderBy: { model: 'asc' },
      take: limit,
    });
    return rows.map((row) => row.model);
  }
}

function toVehicle({ shopId: _shopId, ...row }: VehicleRow): Vehicle {
  return row;
}

/** An inclusive range; a missing bound leaves that side open. */
function rangeOf(min: number | undefined, max: number | undefined): { gte?: number; lte?: number } {
  return { ...(min === undefined ? {} : { gte: min }), ...(max === undefined ? {} : { lte: max }) };
}
