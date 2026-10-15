import type { ShopContact, ShopProfile } from '../../domain/shop.js';

export interface ShopRepository {
  findProfile(shopId: string): Promise<ShopProfile | null>;
  /** Null when the shop does not exist. */
  updateContact(shopId: string, contact: ShopContact): Promise<ShopProfile | null>;
}
