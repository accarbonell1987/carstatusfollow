import type { ShopContact, ShopLogoLinker, ShopProfile, ShopSettings } from '../../domain/shop.js';

import type { ShopRepository } from './shop.repository.js';

interface StoredShop extends ShopContact {
  currency: string;
  timezone: string;
  logoKey: string | null;
}

/** In-memory implementation for tests: every shop starts named after its id and is its own tenant. */
export class ShopInMemoryRepository implements ShopRepository {
  private readonly shops = new Map<string, StoredShop>();

  constructor(private readonly logoUrl: ShopLogoLinker) {}

  private read(shopId: string): StoredShop {
    return (
      this.shops.get(shopId) ?? {
        name: `Taller ${shopId}`,
        slogan: null,
        address: null,
        phone: null,
        email: null,
        website: null,
        location: null,
        currency: 'ARS',
        timezone: 'America/Argentina/Buenos_Aires',
        logoKey: null,
      }
    );
  }

  findTenantId(shopId: string): Promise<string | null> {
    return Promise.resolve(shopId);
  }

  findProfile(shopId: string): Promise<ShopProfile | null> {
    const { logoKey, ...shop } = this.read(shopId);
    return Promise.resolve({ ...shop, logoUrl: this.logoUrl(shopId, logoKey) });
  }

  update(
    shopId: string,
    { currency, timezone, ...contact }: ShopSettings
  ): Promise<ShopProfile | null> {
    const current = this.read(shopId);
    this.shops.set(shopId, {
      ...current,
      ...contact,
      currency: currency ?? current.currency,
      timezone: timezone ?? current.timezone,
    });
    return this.findProfile(shopId);
  }

  findLogoKey(shopId: string): Promise<string | null> {
    return Promise.resolve(this.read(shopId).logoKey);
  }

  setLogoKey(shopId: string, logoKey: string | null): Promise<ShopProfile | null> {
    this.shops.set(shopId, { ...this.read(shopId), logoKey });
    return this.findProfile(shopId);
  }
}
