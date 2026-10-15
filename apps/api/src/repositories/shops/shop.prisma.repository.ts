import type { ShopProfile } from '../../domain/shop.js';
import type { PrismaClient } from '../../generated/prisma/client.js';

import type { ShopRepository } from './shop.repository.js';

export class ShopPrismaRepository implements ShopRepository {
  constructor(private readonly database: PrismaClient) {}

  findProfile(shopId: string): Promise<ShopProfile | null> {
    return this.database.shop.findUnique({
      where: { id: shopId },
      select: { name: true, currency: true, timezone: true },
    });
  }
}
