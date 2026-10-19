/** Where the shop is, for the map in the customer portal. */
export interface ShopLocation {
  latitude: number;
  longitude: number;
}

/** What the owner tells customers about the shop: the portal, emails and documents show it. */
export interface ShopContact {
  name: string;
  slogan: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  location: ShopLocation | null;
}

/**
 * What the owner edits here. Not the name: it is the organization's name in the
 * core-platform hub, synced on every visit. Currency and timezone stay as they are when
 * left out.
 */
export interface ShopSettings extends Omit<ShopContact, 'name'> {
  currency?: string | undefined;
  timezone?: string | undefined;
}

/** The shop as documents, messages and the portal need it. */
export interface ShopProfile extends ShopContact {
  currency: string;
  timezone: string;
  /** A permanent public link to the logo, so an email read months later still shows it. */
  logoUrl: string | null;
}

/** The currencies a shop can pick: the region's, plus dollars and euros. */
export const SHOP_CURRENCIES = [
  'ARS',
  'PYG',
  'UYU',
  'BOB',
  'BRL',
  'CLP',
  'COP',
  'PEN',
  'MXN',
  'USD',
  'EUR',
] as const;

/** True for a timezone the runtime knows, like "America/Asuncion". */
export function isKnownTimezone(timezone: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
}

/** A new name per upload, so a cached copy of the old logo never stands in for the new one. */
export function shopLogoKey(shopId: string, logoId: string, extension: string): string {
  return `shops/${shopId}/logo/${logoId}.${extension}`;
}

/** The file name a logo link ends in; the public route checks it against the stored key. */
export function shopLogoFileName(logoKey: string): string {
  return logoKey.slice(logoKey.lastIndexOf('/') + 1);
}

/** Builds the public link of a shop's logo; null when the shop has none. */
export type ShopLogoLinker = (shopId: string, logoKey: string | null) => string | null;

/** Logos are served by the API itself at `{publicApiUrl}/shop-logos/{shopId}/{file}`. */
export function createShopLogoLinker(publicApiUrl: string): ShopLogoLinker {
  const base = publicApiUrl.replace(/\/+$/, '');
  return (shopId, logoKey) =>
    logoKey ? `${base}/shop-logos/${shopId}/${shopLogoFileName(logoKey)}` : null;
}

/**
 * Accepts the site as people type it ("taller.com.py") and stores a link that opens. Blank is
 * null; anything that is not a web address is undefined, for the caller to reject.
 */
export function normalizeWebsite(value: string | null): string | null | undefined {
  const text = value?.trim() ?? '';
  if (text === '') {
    return null;
  }
  const withScheme = /^https?:\/\//i.test(text) ? text : `https://${text}`;
  try {
    const url = new URL(withScheme);
    return url.hostname.includes('.') ? withScheme : undefined;
  } catch {
    return undefined;
  }
}
