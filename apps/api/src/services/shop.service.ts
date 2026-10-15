import type { ShopContact, ShopProfile } from '../domain/shop.js';
import { NotFoundError } from '../errors.js';
import { blankToNull } from '../lib/text.js';
import type { ShopRepository } from '../repositories/shops/index.js';

/** The shop's own profile: what the owner tells customers about it. */
export class ShopService {
  constructor(private readonly repository: ShopRepository) {}

  async get(shopId: string): Promise<ShopProfile> {
    const shop = await this.repository.findProfile(shopId);
    if (!shop) {
      throw new NotFoundError('Shop', shopId);
    }
    return shop;
  }

  async updateContact(shopId: string, contact: ShopContact): Promise<ShopProfile> {
    const updated = await this.repository.updateContact(shopId, {
      name: contact.name.trim(),
      slogan: blankToNull(contact.slogan),
      address: blankToNull(contact.address),
      phone: blankToNull(contact.phone),
      location: contact.location,
    });
    if (!updated) {
      throw new NotFoundError('Shop', shopId);
    }
    return updated;
  }
}
