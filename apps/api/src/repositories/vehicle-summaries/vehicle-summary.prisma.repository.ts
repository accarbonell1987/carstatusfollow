import type { PrismaClient } from '../../generated/prisma/client.js';

import type {
  NewVehicleSummary,
  StoredVehicleSummary,
  VehicleSummaryRepository,
} from './vehicle-summary.repository.js';

const select = {
  id: true,
  vehicleId: true,
  fingerprint: true,
  text: true,
  alerts: true,
  audioKey: true,
  audioContentType: true,
  createdAt: true,
} as const;

export class VehicleSummaryPrismaRepository implements VehicleSummaryRepository {
  constructor(private readonly database: PrismaClient) {}

  find(shopId: string, vehicleId: string): Promise<StoredVehicleSummary | null> {
    return this.database.vehicleSummary.findFirst({ where: { shopId, vehicleId }, select });
  }

  save(
    shopId: string,
    vehicleId: string,
    summary: NewVehicleSummary
  ): Promise<StoredVehicleSummary> {
    const { cacheReadTokens: _cacheReadTokens, ...data } = summary;
    const fresh = { ...data, audioKey: null, audioContentType: null, createdAt: new Date() };
    return this.database.vehicleSummary.upsert({
      where: { vehicleId },
      create: { ...fresh, shopId, vehicleId },
      update: fresh,
      select,
    });
  }

  async attachAudio(
    shopId: string,
    id: string,
    audio: { key: string; contentType: string }
  ): Promise<void> {
    await this.database.vehicleSummary.updateMany({
      where: { shopId, id },
      data: { audioKey: audio.key, audioContentType: audio.contentType },
    });
  }
}
