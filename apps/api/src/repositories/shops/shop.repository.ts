import type { ShopProfile } from '../../domain/shop.js';

export interface ShopRepository {
  findProfile(shopId: string): Promise<ShopProfile | null>;
}
