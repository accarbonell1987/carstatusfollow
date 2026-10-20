import type { ActivityMark, NewUsageEvent, ShopUsage } from '../../domain/usage.js';

/** Activity marks and usage events, and the per-shop numbers Corehub reads from them. */
export interface UsageRepository {
  /** Records that the person used CarStatus that day; marking the same day again is a no-op. */
  markActive(mark: ActivityMark): Promise<void>;
  addEvent(event: NewUsageEvent): Promise<void>;
  /** Every shop's numbers, with 7- and 30-day windows counted back from `now`. */
  getShopUsage(now: Date): Promise<ShopUsage[]>;
}
