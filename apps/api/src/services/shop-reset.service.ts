import type { ShopResetSummary } from '../domain/shop-reset.js';
import { NotFoundError, ShopResetNameMismatchError } from '../errors.js';
import type { ShopResetRepository } from '../repositories/shop-reset/index.js';
import type { PhotoStorage } from '../storage/index.js';

const toComparable = (name: string): string => name.trim().toLocaleLowerCase('es');

/**
 * Empties a pilot shop of what it recorded (see domain/shop-reset.ts), on Corehub's request.
 * It cannot be undone, so the caller repeats the shop's name, as the SuperAdmin typed it.
 */
export class ShopResetService {
  constructor(
    private readonly repository: ShopResetRepository,
    private readonly storage: PhotoStorage
  ) {}

  async reset(tenantId: string, confirmName: string): Promise<ShopResetSummary> {
    const shop = await this.repository.findByTenant(tenantId);
    if (!shop) {
      throw new NotFoundError('Shop for tenant', tenantId);
    }
    if (toComparable(confirmName) !== toComparable(shop.name)) {
      throw new ShopResetNameMismatchError();
    }

    const { counts, fileKeys } = await this.repository.reset(shop.id);
    // The rows are gone already; a file left behind is wasted space, not a wrong answer.
    try {
      await this.storage.remove(fileKeys);
    } catch (error) {
      console.warn(`Shop ${shop.id} was reset but ${String(fileKeys.length)} files remain`, error);
    }
    return { shopId: shop.id, shopName: shop.name, counts };
  }
}
