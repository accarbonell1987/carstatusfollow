import type { Part, PartInput } from '../../domain/catalog.js';
import type { Page, PageQuery } from '../../domain/pagination.js';
import type { PartPriceChange, PartPriceChangeResult } from '../../domain/part-price-change.js';

import type { PartRepository } from './part.repository.js';

interface StoredPart extends Part {
  shopId: string;
}

/** In-memory implementation for tests. */
export class PartInMemoryRepository implements PartRepository {
  private parts: StoredPart[] = [];
  private readonly appliedPriceChanges = new Map<string, number>();
  private nextId = 1;

  list(shopId: string, { page, pageSize, search }: PageQuery): Promise<Page<Part>> {
    const needle = search?.toLowerCase();
    const matches = this.parts
      .filter((part) => part.shopId === shopId)
      .filter(
        (part) =>
          !needle ||
          [part.name, part.sku, part.brand].some((value) => value?.toLowerCase().includes(needle))
      )
      .sort((first, second) => first.name.localeCompare(second.name));
    const data = matches.slice((page - 1) * pageSize, page * pageSize).map(toPart);
    return Promise.resolve({ data, total: matches.length, page, pageSize });
  }

  findById(shopId: string, id: string): Promise<Part | null> {
    const found = this.find(shopId, id);
    return Promise.resolve(found ? toPart(found) : null);
  }

  isSkuTaken(shopId: string, sku: string, exceptId?: string): Promise<boolean> {
    return Promise.resolve(
      this.parts.some((part) => part.shopId === shopId && part.id !== exceptId && part.sku === sku)
    );
  }

  create(shopId: string, input: PartInput): Promise<Part> {
    const now = new Date();
    const part: StoredPart = {
      ...input,
      id: `part-${String(this.nextId++)}`,
      shopId,
      createdAt: now,
      updatedAt: now,
    };
    this.parts.push(part);
    return Promise.resolve(toPart(part));
  }

  update(shopId: string, id: string, input: PartInput): Promise<Part | null> {
    const found = this.find(shopId, id);
    if (!found) {
      return Promise.resolve(null);
    }
    Object.assign(found, input, { updatedAt: new Date() });
    return Promise.resolve(toPart(found));
  }

  listAll(shopId: string): Promise<Part[]> {
    return Promise.resolve(
      this.parts
        .filter((part) => part.shopId === shopId)
        .sort((first, second) => first.name.localeCompare(second.name))
        .map(toPart)
    );
  }

  async changePrices(
    shopId: string,
    previewToken: string,
    plan: (parts: Part[]) => readonly Pick<PartPriceChange, 'id' | 'after'>[]
  ): Promise<PartPriceChangeResult> {
    const parts = await this.listAll(shopId);
    const applied = this.appliedPriceChanges.get(`${shopId}:${previewToken}`);
    if (applied !== undefined) {
      return { changed: applied, isRepeat: true };
    }
    const changes = plan(parts);
    for (const { id, after } of changes) {
      Object.assign(this.find(shopId, id) ?? {}, { unitPrice: after, updatedAt: new Date() });
    }
    this.appliedPriceChanges.set(`${shopId}:${previewToken}`, changes.length);
    return { changed: changes.length, isRepeat: false };
  }

  findPriceChange(shopId: string, previewToken: string): Promise<number | null> {
    return Promise.resolve(this.appliedPriceChanges.get(`${shopId}:${previewToken}`) ?? null);
  }

  delete(shopId: string, id: string): Promise<boolean> {
    const before = this.parts.length;
    this.parts = this.parts.filter((part) => !(part.shopId === shopId && part.id === id));
    return Promise.resolve(this.parts.length < before);
  }

  private find(shopId: string, id: string): StoredPart | undefined {
    return this.parts.find((part) => part.shopId === shopId && part.id === id);
  }
}

function toPart({ shopId: _shopId, ...part }: StoredPart): Part {
  return { ...part };
}
