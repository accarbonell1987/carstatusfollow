import { photoExtensions, type PhotoUpload } from '../domain/photo.js';
import {
  normalizeWebsite,
  shopLogoFileName,
  shopLogoKey,
  type ShopProfile,
  type ShopSettings,
} from '../domain/shop.js';
import { NotFoundError, ValidationError } from '../errors.js';
import { blankToNull } from '../lib/text.js';
import type { ShopRepository } from '../repositories/shops/index.js';
import type { PhotoStorage, StoredFile } from '../storage/index.js';

import { PhotoFiles } from './photo-files.js';

/** The shop's own profile: what the owner tells customers about it, logo included. */
export class ShopService {
  private readonly files: PhotoFiles;

  constructor(
    private readonly repository: ShopRepository,
    private readonly storage: PhotoStorage
  ) {
    this.files = new PhotoFiles(storage);
  }

  async get(shopId: string): Promise<ShopProfile> {
    const shop = await this.repository.findProfile(shopId);
    if (!shop) {
      throw new NotFoundError('Shop', shopId);
    }
    return shop;
  }

  async update(shopId: string, settings: ShopSettings): Promise<ShopProfile> {
    const website = normalizeWebsite(settings.website);
    if (website === undefined) {
      throw new ValidationError('The website is not a web address');
    }
    const updated = await this.repository.update(shopId, {
      name: settings.name.trim(),
      slogan: blankToNull(settings.slogan),
      address: blankToNull(settings.address),
      phone: blankToNull(settings.phone),
      email: blankToNull(settings.email),
      website,
      location: settings.location,
      currency: settings.currency,
      timezone: settings.timezone,
    });
    if (!updated) {
      throw new NotFoundError('Shop', shopId);
    }
    return updated;
  }

  /** Replaces the logo: the new file goes in first, the old one leaves once nothing points to it. */
  async setLogo(shopId: string, upload: PhotoUpload): Promise<ShopProfile> {
    this.files.assertAcceptable(upload);
    const previousKey = await this.repository.findLogoKey(shopId);
    const extension = photoExtensions[upload.contentType] ?? 'bin';
    const key = shopLogoKey(shopId, this.files.newId(), extension);
    await this.storage.put(key, upload.body, upload.contentType);
    const updated = await this.repository.setLogoKey(shopId, key);
    if (!updated) {
      await this.storage.remove([key]);
      throw new NotFoundError('Shop', shopId);
    }
    if (previousKey) {
      await this.storage.remove([previousKey]);
    }
    return updated;
  }

  /** Back to the name alone, in the header, the portal and emails. */
  async removeLogo(shopId: string): Promise<ShopProfile> {
    const previousKey = await this.repository.findLogoKey(shopId);
    const updated = await this.repository.setLogoKey(shopId, null);
    if (!updated) {
      throw new NotFoundError('Shop', shopId);
    }
    if (previousKey) {
      await this.storage.remove([previousKey]);
    }
    return updated;
  }

  /**
   * The logo file behind a public link. Only the current logo is served, so a replaced or
   * removed one stops loading and a guessed name finds nothing.
   */
  async getLogoFile(shopId: string, fileName: string): Promise<StoredFile> {
    const key = await this.repository.findLogoKey(shopId);
    const file = key && shopLogoFileName(key) === fileName ? await this.storage.get(key) : null;
    if (!file) {
      throw new NotFoundError('Shop logo', fileName);
    }
    return file;
  }
}
