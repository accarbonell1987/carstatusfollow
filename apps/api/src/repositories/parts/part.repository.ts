import type { Part, PartInput } from '../../domain/catalog.js';
import type { Page, PageQuery } from '../../domain/pagination.js';
import type { PartPriceChange, PartPriceChangeResult } from '../../domain/part-price-change.js';

/** Every method takes the shop first: no query exists without it. */
export interface PartRepository {
  list(shopId: string, query: PageQuery): Promise<Page<Part>>;
  findById(shopId: string, id: string): Promise<Part | null>;
  /** Codes are stored uppercase, so the match is exact. */
  isSkuTaken(shopId: string, sku: string, exceptId?: string): Promise<boolean>;
  create(shopId: string, input: PartInput): Promise<Part>;
  update(shopId: string, id: string, input: PartInput): Promise<Part | null>;
  /** Every part of the shop, by name. */
  listAll(shopId: string): Promise<Part[]>;
  /**
   * Writes the prices `plan` returns for the shop's current parts, all or none. No other write
   * to those parts lands between reading them and saving; if `plan` throws, nothing changes.
   * The token is kept with the prices: one already applied returns its result without a plan.
   */
  changePrices(
    shopId: string,
    previewToken: string,
    plan: (parts: Part[]) => readonly Pick<PartPriceChange, 'id' | 'after'>[]
  ): Promise<PartPriceChangeResult>;
  /**
   * How many prices the change with this token moved, or null if it was not applied. Waits for
   * one being saved right now, so null never means "almost".
   */
  findPriceChange(shopId: string, previewToken: string): Promise<number | null>;
  delete(shopId: string, id: string): Promise<boolean>;
}
