import type { PrismaClient } from '../../generated/prisma/client.js';

import type {
  ExistingCatalog,
  StarterCatalogAdditions,
  StarterCatalogRepository,
} from './starter-catalog.repository.js';

export class StarterCatalogPrismaRepository implements StarterCatalogRepository {
  constructor(private readonly database: PrismaClient) {}

  async findExisting(shopId: string): Promise<ExistingCatalog> {
    const [serviceTypes, parts, ruleScopes, repairTemplates] = await this.database.$transaction([
      this.database.serviceType.findMany({ where: { shopId }, select: { id: true, name: true } }),
      this.database.part.findMany({ where: { shopId }, select: { name: true } }),
      // Rules of single vehicles do not count: the starter plans are shop-wide.
      this.database.maintenanceRule.findMany({
        where: { shopId, vehicleId: null },
        select: { serviceTypeId: true, vehicleType: true },
      }),
      this.database.repairTemplate.findMany({ where: { shopId }, select: { name: true } }),
    ]);
    return {
      serviceTypes,
      partNames: parts.map((part) => part.name),
      ruleScopes,
      repairTemplateNames: repairTemplates.map((template) => template.name),
    };
  }

  async insert(shopId: string, additions: StarterCatalogAdditions): Promise<void> {
    await this.database.$transaction(async (transaction) => {
      // skipDuplicates covers a second load racing this one on the (shop, name) unique key.
      await transaction.serviceType.createMany({
        data: additions.serviceTypes.map((serviceType) => ({ ...serviceType, shopId })),
        skipDuplicates: true,
      });
      await transaction.part.createMany({
        data: additions.parts.map((part) => ({ ...part, shopId })),
      });
      for (const { stages, ...template } of additions.repairTemplates) {
        await transaction.repairTemplate.create({
          data: {
            ...template,
            shopId,
            stages: {
              create: stages.map((stage, position) => ({ ...stage, position, shopId })),
            },
          },
        });
      }
      if (additions.rules.length === 0) {
        return;
      }
      const serviceTypes = await transaction.serviceType.findMany({
        where: { shopId },
        select: { id: true, name: true },
      });
      const idByName = new Map(
        serviceTypes.map((serviceType) => [serviceType.name.toLowerCase(), serviceType.id])
      );
      await transaction.maintenanceRule.createMany({
        data: additions.rules.map(({ serviceTypeName, ...rule }) => {
          const serviceTypeId = idByName.get(serviceTypeName.toLowerCase());
          if (!serviceTypeId) {
            // A mistake in the catalog data: throwing rolls the whole load back.
            throw new Error(`Starter catalog rule names an unknown service: ${serviceTypeName}`);
          }
          return { ...rule, serviceTypeId, shopId };
        }),
      });
    });
  }
}
