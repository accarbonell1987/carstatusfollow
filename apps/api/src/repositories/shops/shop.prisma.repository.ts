import type { ShopLogoLinker, ShopProfile, ShopSettings } from '../../domain/shop.js';
import type { PrismaClient } from '../../generated/prisma/client.js';

import type { ShopRepository } from './shop.repository.js';

const profileSelect = {
  id: true,
  name: true,
  slogan: true,
  address: true,
  phone: true,
  email: true,
  website: true,
  latitude: true,
  longitude: true,
  currency: true,
  timezone: true,
  logoKey: true,
} as const;

interface ShopRow {
  id: string;
  name: string;
  slogan: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  latitude: number | null;
  longitude: number | null;
  currency: string;
  timezone: string;
  logoKey: string | null;
}

export class ShopPrismaRepository implements ShopRepository {
  constructor(
    private readonly database: PrismaClient,
    private readonly logoUrl: ShopLogoLinker
  ) {}

  // The table keeps two nullable columns; the domain only knows a whole location or none.
  private toProfile({ id, latitude, longitude, logoKey, ...rest }: ShopRow): ShopProfile {
    return {
      ...rest,
      location: latitude === null || longitude === null ? null : { latitude, longitude },
      logoUrl: this.logoUrl(id, logoKey),
    };
  }

  async findProfile(shopId: string): Promise<ShopProfile | null> {
    const shop = await this.database.shop.findUnique({
      where: { id: shopId },
      select: profileSelect,
    });
    return shop ? this.toProfile(shop) : null;
  }

  async update(
    shopId: string,
    { location, currency, timezone, ...contact }: ShopSettings
  ): Promise<ShopProfile | null> {
    const { count } = await this.database.shop.updateMany({
      where: { id: shopId },
      data: {
        ...contact,
        ...(currency === undefined ? {} : { currency }),
        ...(timezone === undefined ? {} : { timezone }),
        latitude: location?.latitude ?? null,
        longitude: location?.longitude ?? null,
      },
    });
    return count === 0 ? null : this.findProfile(shopId);
  }

  async findLogoKey(shopId: string): Promise<string | null> {
    const shop = await this.database.shop.findUnique({
      where: { id: shopId },
      select: { logoKey: true },
    });
    return shop?.logoKey ?? null;
  }

  async findTenantId(shopId: string): Promise<string | null> {
    const shop = await this.database.shop.findUnique({
      where: { id: shopId },
      select: { tenantId: true },
    });
    return shop?.tenantId ?? null;
  }

  async setLogoKey(shopId: string, logoKey: string | null): Promise<ShopProfile | null> {
    const { count } = await this.database.shop.updateMany({
      where: { id: shopId },
      data: { logoKey },
    });
    return count === 0 ? null : this.findProfile(shopId);
  }
}
