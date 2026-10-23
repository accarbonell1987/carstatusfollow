import type { Page, PageQuery } from '../../domain/pagination.js';
import type { CatalogMakeQuery, CatalogModelQuery } from '../../domain/vehicle-catalog.js';
import {
  IN_SHOP_ORDER_STATUSES,
  isInShopStatus,
  NO_ACTIVITY,
  normalizePlate,
  type Vehicle,
  type VehicleActivity,
  type VehicleInput,
  type VehicleListQuery,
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
      idleSince,
      inShop,
      ids,
    }: PageQuery & VehicleListQuery
  ): Promise<Page<Vehicle>> {
    const where: Prisma.VehicleWhereInput = { shopId };
    // Several filters look at the orders; each one is its own condition.
    const orderConditions: Prisma.VehicleWhereInput[] = [];
    if (ids) {
      where.id = { in: [...ids] };
    }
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
      orderConditions.push({ serviceOrders: { some: { openedAt: { gte: visitedSince } } } });
    }
    if (idleSince) {
      orderConditions.push({
        serviceOrders: { none: { openedAt: { gte: idleSince }, status: { not: 'cancelled' } } },
      });
    }
    if (inShop) {
      orderConditions.push({
        serviceOrders: { some: { status: { in: [...IN_SHOP_ORDER_STATUSES] } } },
      });
    }
    if (orderConditions.length > 0) {
      where.AND = orderConditions;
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
    const activity = await this.activityOf(
      shopId,
      rows.map((row) => row.id)
    );
    return {
      data: rows.map((row) => toVehicle(row, activity.get(row.id))),
      total,
      page,
      pageSize,
    };
  }

  async findById(shopId: string, id: string): Promise<Vehicle | null> {
    const row = await this.database.vehicle.findFirst({
      where: { id, shopId },
      include: withOwner,
    });
    if (!row) {
      return null;
    }
    const activity = await this.activityOf(shopId, [row.id]);
    return toVehicle(row, activity.get(row.id));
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
    return toVehicle(row, NO_ACTIVITY);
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

  /**
   * The last visit and the open order of each vehicle: two bounded queries for the whole
   * page instead of loading every vehicle's history.
   */
  private async activityOf(
    shopId: string,
    vehicleIds: string[]
  ): Promise<Map<string, VehicleActivity>> {
    if (vehicleIds.length === 0) {
      return new Map();
    }
    const scope = { shopId, vehicleId: { in: vehicleIds } };
    const [lastVisits, openOrders] = await Promise.all([
      this.database.serviceOrder.groupBy({
        by: ['vehicleId'],
        where: { ...scope, status: { not: 'cancelled' } },
        _max: { openedAt: true },
      }),
      this.database.serviceOrder.findMany({
        where: { ...scope, status: { in: [...IN_SHOP_ORDER_STATUSES] } },
        select: { id: true, number: true, status: true, openedAt: true, vehicleId: true },
        orderBy: { openedAt: 'desc' },
      }),
    ]);
    return new Map(
      vehicleIds.map((vehicleId): [string, VehicleActivity] => {
        // Newest first, so the first open order is the one the vehicle is here for now.
        const open = openOrders.find((order) => order.vehicleId === vehicleId);
        return [
          vehicleId,
          {
            lastVisitAt:
              lastVisits.find((visit) => visit.vehicleId === vehicleId)?._max.openedAt ?? null,
            openOrder:
              open && isInShopStatus(open.status)
                ? { id: open.id, number: open.number, status: open.status }
                : null,
          },
        ];
      })
    );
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

function toVehicle(
  { shopId: _shopId, ...row }: VehicleRow,
  activity: VehicleActivity | undefined
): Vehicle {
  return { ...row, activity: activity ?? NO_ACTIVITY };
}

/** An inclusive range; a missing bound leaves that side open. */
function rangeOf(min: number | undefined, max: number | undefined): { gte?: number; lte?: number } {
  return { ...(min === undefined ? {} : { gte: min }), ...(max === undefined ? {} : { lte: max }) };
}
