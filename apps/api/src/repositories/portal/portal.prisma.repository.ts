import type {
  NewPortalGrant,
  NewPortalLink,
  PortalGrant,
  PortalSessionRecord,
  VehicleByCode,
} from '../../domain/portal.js';
import type { PrismaClient } from '../../generated/prisma/client.js';

import type { PortalRepository } from './portal.repository.js';

const grantFields = { id: true, shopId: true, customerId: true, expiresAt: true } as const;

export class PortalPrismaRepository implements PortalRepository {
  constructor(private readonly database: PrismaClient) {}

  async findVehicleByCode(code: string): Promise<VehicleByCode | null> {
    const vehicle = await this.database.vehicle.findUnique({
      where: { portalCode: code },
      select: { id: true, shopId: true, customerId: true, make: true, model: true },
    });
    return vehicle
      ? {
          shopId: vehicle.shopId,
          vehicleId: vehicle.id,
          customerId: vehicle.customerId,
          make: vehicle.make,
          model: vehicle.model,
        }
      : null;
  }

  async assignVehicleCode(shopId: string, vehicleId: string, code: string): Promise<string | null> {
    // Conditional update: two people printing at once both end up with the first code.
    await this.database.vehicle.updateMany({
      where: { id: vehicleId, shopId, portalCode: null },
      data: { portalCode: code },
    });
    const vehicle = await this.database.vehicle.findFirst({
      where: { id: vehicleId, shopId },
      select: { portalCode: true },
    });
    return vehicle?.portalCode ?? null;
  }

  async createLink(shopId: string, link: NewPortalLink): Promise<void> {
    await this.database.portalLink.create({ data: { shopId, ...link } });
  }

  findLinkByTokenHash(tokenHash: string): Promise<PortalGrant | null> {
    return this.database.portalLink.findUnique({ where: { tokenHash }, select: grantFields });
  }

  async findLatestRequestAt(shopId: string, customerId: string): Promise<Date | null> {
    const latest = await this.database.portalLink.findFirst({
      where: { shopId, customerId, requested: true },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true },
    });
    return latest?.createdAt ?? null;
  }

  async createSession(shopId: string, session: NewPortalGrant): Promise<void> {
    await this.database.portalSession.create({ data: { shopId, ...session } });
  }

  findSessionByTokenHash(tokenHash: string): Promise<PortalSessionRecord | null> {
    return this.database.portalSession.findUnique({
      where: { tokenHash },
      select: { ...grantFields, revokedAt: true },
    });
  }

  async revokeSession(id: string, revokedAt: Date): Promise<void> {
    await this.database.portalSession.update({ where: { id }, data: { revokedAt } });
  }
}
