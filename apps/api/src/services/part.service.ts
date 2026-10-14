import type { Part, PartInput } from '../domain/catalog.js';
import type { Page, PageQuery } from '../domain/pagination.js';
import { NotFoundError, PartSkuTakenError } from '../errors.js';
import { blankToNull } from '../lib/text.js';
import type { PartRepository } from '../repositories/parts/index.js';

export class PartService {
  constructor(private readonly repository: PartRepository) {}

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

function normalizePart(input: PartInput): PartInput {
  return {
    ...input,
    sku: blankToNull(input.sku)?.toUpperCase() ?? null,
    name: input.name.trim(),
    brand: blankToNull(input.brand),
  };
}
