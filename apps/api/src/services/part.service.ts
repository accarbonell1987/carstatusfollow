import type { Part, PartInput } from '../domain/catalog.js';
import type { Page, PageQuery } from '../domain/pagination.js';
import {
  createPreviewToken,
  isPreviewOf,
  isValidPercent,
  listBrands,
  MAX_PRICE,
  planPriceChange,
  type PartPriceChangePreview,
  type PartPriceChangeRequest,
  type PartPriceChangeResult,
} from '../domain/part-price-change.js';
import {
  InvalidPricePercentError,
  NotFoundError,
  PartPriceTooHighError,
  PartSkuTakenError,
  PricePreviewOutdatedError,
} from '../errors.js';
import { blankToNull } from '../lib/text.js';
import type { PartRepository } from '../repositories/parts/index.js';
import type { ShopRepository } from '../repositories/shops/index.js';

export class PartService {
  constructor(
    private readonly repository: PartRepository,
    private readonly shops: Pick<ShopRepository, 'findProfile'>
  ) {}

  list(shopId: string, query: PageQuery): Promise<Page<Part>> {
    return this.repository.list(shopId, query);
  }

  async get(shopId: string, id: string): Promise<Part> {
    const part = await this.repository.findById(shopId, id);
    if (!part) {
      throw new NotFoundError('Part', id);
    }
    return part;
  }

  async create(shopId: string, input: PartInput): Promise<Part> {
    const normalized = normalizePart(input);
    await this.assertSkuFree(shopId, normalized.sku);
    return this.repository.create(shopId, normalized);
  }

  async update(shopId: string, id: string, changes: Partial<PartInput>): Promise<Part> {
    const { sku, name, brand, unitPrice } = await this.get(shopId, id);
    const normalized = normalizePart({ sku, name, brand, unitPrice, ...changes });
    await this.assertSkuFree(shopId, normalized.sku, id);
    const updated = await this.repository.update(shopId, id, normalized);
    if (!updated) {
      throw new NotFoundError('Part', id);
    }
    return updated;
  }

  async delete(shopId: string, id: string): Promise<void> {
    if (!(await this.repository.delete(shopId, id))) {
      throw new NotFoundError('Part', id);
    }
  }

  async listBrands(shopId: string): Promise<string[]> {
    return listBrands(await this.repository.listAll(shopId));
  }

  /** What changing the prices would do, without writing anything. */
  async previewPriceChange(
    shopId: string,
    request: PartPriceChangeRequest
  ): Promise<PartPriceChangePreview> {
    const currency = await this.getCurrency(shopId);
    const { preview, fingerprint } = planChecked(
      await this.repository.listAll(shopId),
      request,
      currency
    );
    return { ...preview, previewToken: createPreviewToken(fingerprint) };
  }

  /**
   * Applies a previewed change to every part in it or, if any price moved since, to none. Asked
   * again for the same preview, it answers what was saved and writes nothing.
   */
  async applyPriceChange(
    shopId: string,
    request: PartPriceChangeRequest,
    previewToken: string
  ): Promise<PartPriceChangeResult> {
    const currency = await this.getCurrency(shopId);
    return this.repository.changePrices(shopId, previewToken, (parts) => {
      const { changes, fingerprint } = planChecked(parts, request, currency);
      if (!isPreviewOf(previewToken, fingerprint)) {
        throw new PricePreviewOutdatedError();
      }
      return changes;
    });
  }

  /** How many prices a previewed change moved; null if it was not applied. */
  async findPriceChange(shopId: string, previewToken: string): Promise<{ changed: number | null }> {
    return { changed: await this.repository.findPriceChange(shopId, previewToken) };
  }

  private async getCurrency(shopId: string): Promise<string> {
    const shop = await this.shops.findProfile(shopId);
    if (!shop) {
      throw new NotFoundError('Shop', shopId);
    }
    return shop.currency;
  }

  private async assertSkuFree(
    shopId: string,
    sku: string | null,
    exceptId?: string
  ): Promise<void> {
    if (sku && (await this.repository.isSkuTaken(shopId, sku, exceptId))) {
      throw new PartSkuTakenError(sku);
    }
  }
}

function planChecked(parts: Part[], request: PartPriceChangeRequest, currency: string) {
  if (!isValidPercent(request.percent)) {
    throw new InvalidPricePercentError();
  }
  const plan = planPriceChange(parts, request, currency);
  if (plan.changes.some(({ after }) => after > MAX_PRICE)) {
    throw new PartPriceTooHighError();
  }
  return plan;
}

function normalizePart(input: PartInput): PartInput {
  return {
    ...input,
    sku: blankToNull(input.sku)?.toUpperCase() ?? null,
    name: input.name.trim(),
    brand: blankToNull(input.brand),
  };
}
