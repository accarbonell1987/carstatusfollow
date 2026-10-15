import type { ShopContact, ShopProfile } from '../../domain/shop.js';

import type { ShopRepository } from './shop.repository.js';

/** In-memory implementation for tests: every shop starts named after its id. */
export class ShopInMemoryRepository implements ShopRepository {
  private readonly contacts = new Map<string, ShopContact>();

  findProfile(shopId: string): Promise<ShopProfile | null> {
    return Promise.resolve({
      name: `Taller ${shopId}`,
      slogan: null,
      address: null,
      phone: null,
      location: null,
      ...this.contacts.get(shopId),
      currency: 'ARS',
      timezone: 'America/Argentina/Buenos_Aires',
    });
  }

  updateContact(shopId: string, contact: ShopContact): Promise<ShopProfile | null> {
    this.contacts.set(shopId, contact);
    return this.findProfile(shopId);
  }
}
