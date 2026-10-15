/** Where the shop is, for the map in the customer portal. */
export interface ShopLocation {
  latitude: number;
  longitude: number;
}

/** What the owner tells customers about the shop: the portal and printed documents show it. */
export interface ShopContact {
  name: string;
  slogan: string | null;
  address: string | null;
  phone: string | null;
  location: ShopLocation | null;
}

/** The shop as documents, messages and the portal need it. */
export interface ShopProfile extends ShopContact {
  currency: string;
  timezone: string;
}
