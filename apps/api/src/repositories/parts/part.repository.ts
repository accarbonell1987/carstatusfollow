import type { Part, PartInput } from '../../domain/catalog.js';
import type { Page, PageQuery } from '../../domain/pagination.js';

/** Every method takes the shop first: no query exists without it. */
export interface PartRepository {
  list(shopId: string, query: PageQuery): Promise<Page<Part>>;
  findById(shopId: string, id: string): Promise<Part | null>;
  /** Codes are stored uppercase, so the match is exact. */
  isSkuTaken(shopId: string, sku: string, exceptId?: string): Promise<boolean>;
  create(shopId: string, input: PartInput): Promise<Part>;
  update(shopId: string, id: string, input: PartInput): Promise<Part | null>;
  delete(shopId: string, id: string): Promise<boolean>;
}
