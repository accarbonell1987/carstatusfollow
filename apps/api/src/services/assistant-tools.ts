import { z } from 'zod';

import type { Part } from '../domain/catalog.js';
import type { PartRepository } from '../repositories/parts/index.js';

const MAX_PART_MATCHES = 15;

const QueryInput = z.object({ query: z.string() });

function describePart(part: Part): string {
  return [part.id, part.name, part.brand, part.sku].filter(Boolean).join(' | ');
}

/**
 * The `search_parts` tool every view with a catalog shares: the shop's parts that match, each
 * with its id, so the model cites ids and never invents one. Never a write.
 */
export async function searchPartsForModel(
  parts: Pick<PartRepository, 'list'>,
  shopId: string,
  input: unknown
): Promise<string> {
  const { query } = QueryInput.parse(input);
  const page = await parts.list(shopId, { page: 1, pageSize: MAX_PART_MATCHES, search: query });
  return page.data.length
    ? page.data.map(describePart).join('\n')
    : 'No part in the catalog matches that.';
}
