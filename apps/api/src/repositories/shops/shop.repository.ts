import type { ShopProfile, ShopSettings } from '../../domain/shop.js';

export interface ShopRepository {
  findProfile(shopId: string): Promise<ShopProfile | null>;
  /** Null when the shop does not exist. */
  update(shopId: string, settings: ShopSettings): Promise<ShopProfile | null>;
  /** Where the logo file is in photo storage; null without a logo or a shop. */
  findLogoKey(shopId: string): Promise<string | null>;
  /** Null when the shop does not exist. */
  setLogoKey(shopId: string, logoKey: string | null): Promise<ShopProfile | null>;
}
