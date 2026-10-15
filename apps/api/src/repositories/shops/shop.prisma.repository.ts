import type { ShopContact, ShopProfile } from '../../domain/shop.js';
import type { PrismaClient } from '../../generated/prisma/client.js';

import type { ShopRepository } from './shop.repository.js';

const profileSelect = {
  name: true,
  slogan: true,
  address: true,
  phone: true,
  latitude: true,
  longitude: true,
  currency: true,
  timezone: true,
} as const;

interface ShopRow {
  name: string;
  slogan: string | null;
  address: string | null;
  phone: string | null;
  latitude: number | null;
  longitude: number | null;
  currency: string;
  timezone: string;
}

// The table keeps two nullable columns; the domain only knows a whole location or none.
function toProfile({ latitude, longitude, ...rest }: ShopRow): ShopProfile {
  return {
    ...rest,
    location: latitude === null || longitude === null ? null : { latitude, longitude },
  };
}

export class ShopPrismaRepository implements ShopRepository {
  constructor(private readonly database: PrismaClient) {}

  async findProfile(shopId: string): Promise<ShopProfile | null> {
    const shop = await this.database.shop.findUnique({
      where: { id: shopId },
      select: profileSelect,
    });
    return shop ? toProfile(shop) : null;
  }

  async updateContact(
    shopId: string,
    { location, ...contact }: ShopContact
  ): Promise<ShopProfile | null> {
    const { count } = await this.database.shop.updateMany({
      where: { id: shopId },
      data: {
        ...contact,
        latitude: location?.latitude ?? null,
        longitude: location?.longitude ?? null,
      },
    });
    return count === 0 ? null : this.findProfile(shopId);
  }
}
