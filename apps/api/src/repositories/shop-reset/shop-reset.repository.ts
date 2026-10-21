import type { ShopResetResult } from '../../domain/shop-reset.js';

export interface ResettableShop {
  id: string;
  name: string;
}

export interface ShopResetRepository {
  findByTenant(tenantId: string): Promise<ResettableShop | null>;
  /** All or nothing: a reset that fails halfway leaves the shop as it was. */
  reset(shopId: string): Promise<ShopResetResult>;
}
