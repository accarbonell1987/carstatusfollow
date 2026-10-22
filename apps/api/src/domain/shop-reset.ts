/**
 * Emptying a shop of what it recorded, for pilot shops that tried CarStatus with made-up data
 * and start for real afterwards. What it configured stays: services, parts, maintenance
 * plans, repair templates, its profile and logo, and its people (they come from the IAM).
 * The reception assistant's drafts, voice notes and history summaries go with the orders; its
 * settings stay.
 * Comments about CarStatus stay too: they are about the product, not the shop's work.
 */

/** How many rows of each kind went, so whoever ran it can tell it did what they meant. */
export interface ShopResetCounts {
  customers: number;
  vehicles: number;
  vehiclePhotos: number;
  serviceOrders: number;
  orderPhotos: number;
  maintenanceDues: number;
  appointments: number;
  repairJobs: number;
  portalLinks: number;
  portalSessions: number;
  activityDays: number;
  usageEvents: number;
}

/** What the database step hands back: the counts and the files that now belong to no row. */
export interface ShopResetResult {
  counts: ShopResetCounts;
  fileKeys: string[];
}

export interface ShopResetSummary {
  shopId: string;
  shopName: string;
  counts: ShopResetCounts;
}
