import {
  toUtcDay,
  type NewUsageEvent,
  type UsageActor,
  type UsageSummary,
} from '../domain/usage.js';
import type { UsageRepository } from '../repositories/usage/index.js';

export interface UsageServiceOptions {
  /** Injected so the day rollover can be tested without waiting. */
  now?: (() => Date) | undefined;
  /** Where a failed write is reported; the console by default. */
  onError?: ((error: unknown) => void) | undefined;
}

/**
 * Usage metrics for the platform owner. Recording runs on every authenticated request, so
 * it is fire-and-forget: a metrics write never slows down or fails what the person was
 * doing, which is why these methods catch instead of throwing like the other services.
 * Each process remembers who it already marked today, so a person costs one write a day.
 */
export class UsageService {
  private readonly now: () => Date;
  private readonly onError: (error: unknown) => void;
  private markedDay = '';
  private readonly marked = new Set<string>();

  constructor(
    private readonly repository: UsageRepository,
    options: UsageServiceOptions = {}
  ) {
    this.now = options.now ?? (() => new Date());
    this.onError =
      options.onError ??
      ((error) => {
        console.warn('Usage metrics write failed', error);
      });
  }

  trackActivity(shopId: string, actorKind: UsageActor, actorId: string): void {
    const day = toUtcDay(this.now());
    if (day !== this.markedDay) {
      this.markedDay = day;
      this.marked.clear();
    }
    const key = `${shopId}|${actorKind}|${actorId}`;
    if (this.marked.has(key)) {
      return;
    }
    this.marked.add(key);
    this.repository.markActive({ shopId, actorKind, actorId, day }).catch((error: unknown) => {
      // Forget it so the next request tries again.
      this.marked.delete(key);
      this.onError(error);
    });
  }

  trackEvent(event: NewUsageEvent): void {
    this.repository.addEvent(event).catch(this.onError);
  }

  async getSummary(): Promise<UsageSummary> {
    const generatedAt = this.now();
    return { generatedAt, shops: await this.repository.getShopUsage(generatedAt) };
  }
}
