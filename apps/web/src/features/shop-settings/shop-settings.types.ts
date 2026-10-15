import type { Shop, ShopContact, ShopLocation } from '@/types/entities';

/** The form keeps every field as typed; the location is one "lat, lng" box. */
export interface ShopFormData {
  name: string;
  slogan: string;
  address: string;
  phone: string;
  location: string;
}

export function toShopFormData(shop: Shop): ShopFormData {
  return {
    name: shop.name,
    slogan: shop.slogan ?? '',
    address: shop.address ?? '',
    phone: shop.phone ?? '',
    location: shop.location
      ? `${String(shop.location.latitude)}, ${String(shop.location.longitude)}`
      : '',
  };
}

/**
 * Reads "lat, lng" as Google Maps copies it ("-25.304, -57.631"). Blank means no map;
 * anything else that is not a point on Earth is `undefined`, so the form can flag it.
 */
export function parseLocation(text: string): ShopLocation | null | undefined {
  if (text.trim() === '') {
    return null;
  }
  const parts = text.split(',').map((part) => part.trim());
  if (parts.length !== 2 || parts.some((part) => part === '')) {
    return undefined;
  }
  const [latitude, longitude] = parts.map(Number);
  if (
    latitude === undefined ||
    longitude === undefined ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  ) {
    return undefined;
  }
  return { latitude, longitude };
}

/** The payload for `PUT /shop`, or null while the form cannot be saved. */
export function toShopContact(formData: ShopFormData): ShopContact | null {
  const location = parseLocation(formData.location);
  if (formData.name.trim() === '' || location === undefined) {
    return null;
  }
  return {
    name: formData.name,
    slogan: formData.slogan,
    address: formData.address,
    phone: formData.phone,
    location,
  };
}
