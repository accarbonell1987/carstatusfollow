import type { ShopResetResult } from '../../domain/shop-reset.js';
import type { PrismaClient } from '../../generated/prisma/client.js';

import type { ResettableShop, ShopResetRepository } from './shop-reset.repository.js';

export class ShopResetPrismaRepository implements ShopResetRepository {
  constructor(private readonly prisma: PrismaClient) {}

  findByTenant(tenantId: string): Promise<ResettableShop | null> {
    return this.prisma.shop.findUnique({ where: { tenantId }, select: { id: true, name: true } });
  }

  /**
   * Deletes in the order the foreign keys allow: orders hold their vehicle and customer with
   * RESTRICT, and vehicles their customer, so orders go first and customers last. Photos,
   * items, stages, dues, appointments and portal rows would cascade anyway; they are deleted
   * explicitly so the counts say what went.
   */
  reset(shopId: string): Promise<ShopResetResult> {
    const where = { shopId };
    return this.prisma.$transaction(async (tx) => {
      const [orderPhotoFiles, vehiclePhotoFiles, voiceNotes, summaryAudio] = await Promise.all([
        tx.serviceOrderPhoto.findMany({ where, select: { storageKey: true } }),
        tx.vehiclePhoto.findMany({ where, select: { storageKey: true, thumbnailKey: true } }),
        tx.intakeDraft.findMany({
          where: { shopId, audioKey: { not: null } },
          select: { audioKey: true },
        }),
        tx.vehicleSummary.findMany({
          where: { shopId, audioKey: { not: null } },
          select: { audioKey: true },
        }),
      ]);

      const repairJobs = await tx.repairJob.deleteMany({ where });
      // The assistant's drafts quote plates and customers' words; they go with the orders.
      await tx.intakeDraft.deleteMany({ where });
      await tx.vehicleSummary.deleteMany({ where });
      const orderPhotos = await tx.serviceOrderPhoto.deleteMany({ where });
      const serviceOrders = await tx.serviceOrder.deleteMany({ where });
      const appointments = await tx.appointment.deleteMany({ where });
      const maintenanceDues = await tx.maintenanceDue.deleteMany({ where });
      const vehiclePhotos = await tx.vehiclePhoto.deleteMany({ where });
      const vehicles = await tx.vehicle.deleteMany({ where });
      const portalSessions = await tx.portalSession.deleteMany({ where });
      const portalLinks = await tx.portalLink.deleteMany({ where });
      const customers = await tx.customer.deleteMany({ where });
      const activityDays = await tx.activityDay.deleteMany({ where });
      const usageEvents = await tx.usageEvent.deleteMany({ where });
      // Numbering starts over, so the first real order is number 1.
      await tx.shop.update({
        where: { id: shopId },
        data: { orderCounter: 0, repairJobCounter: 0 },
      });

      return {
        counts: {
          customers: customers.count,
          vehicles: vehicles.count,
          vehiclePhotos: vehiclePhotos.count,
          serviceOrders: serviceOrders.count,
          orderPhotos: orderPhotos.count,
          maintenanceDues: maintenanceDues.count,
          appointments: appointments.count,
          repairJobs: repairJobs.count,
          portalLinks: portalLinks.count,
          portalSessions: portalSessions.count,
          activityDays: activityDays.count,
          usageEvents: usageEvents.count,
        },
        fileKeys: [
          ...orderPhotoFiles.map((photo) => photo.storageKey),
          ...vehiclePhotoFiles.flatMap((photo) =>
            photo.thumbnailKey ? [photo.storageKey, photo.thumbnailKey] : [photo.storageKey]
          ),
          ...[...voiceNotes, ...summaryAudio].flatMap((row) =>
            row.audioKey ? [row.audioKey] : []
          ),
        ],
      };
    });
  }
}
