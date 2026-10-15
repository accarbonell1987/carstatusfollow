import type { ShopProfile } from '../../domain/shop.js';

import type { ShopRepository } from './shop.repository.js';

/** In-memory implementation for tests: every shop is named after its id. */
export class ShopInMemoryRepository implements ShopRepository {
  findProfile(shopId: string): Promise<ShopProfile | null> {
    return Promise.resolve({
      name: `Taller ${shopId}`,
      currency: 'ARS',
      timezone: 'America/Argentina/Buenos_Aires',
    });
  }
}
