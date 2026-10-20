import type { ActivityMark, NewUsageEvent, ShopUsage } from '../../domain/usage.js';

import type { UsageRepository } from './usage.repository.js';

/** In-memory implementation for tests: keeps what was written; the summary is set by the test. */
export class UsageInMemoryRepository implements UsageRepository {
  readonly marks: ActivityMark[] = [];
  readonly events: NewUsageEvent[] = [];
  shopUsage: ShopUsage[] = [];

  markActive(mark: ActivityMark): Promise<void> {
    const isKnown = this.marks.some(
      (stored) =>
        stored.shopId === mark.shopId &&
        stored.actorKind === mark.actorKind &&
        stored.actorId === mark.actorId &&
        stored.day === mark.day
    );
    if (!isKnown) {
      this.marks.push(mark);
    }
    return Promise.resolve();
  }

  addEvent(event: NewUsageEvent): Promise<void> {
    this.events.push(event);
    return Promise.resolve();
  }

  getShopUsage(): Promise<ShopUsage[]> {
    return Promise.resolve(this.shopUsage);
  }
}
