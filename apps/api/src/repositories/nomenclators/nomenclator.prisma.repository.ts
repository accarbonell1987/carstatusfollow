import { missingNomenclators, type NomenclatorEntry } from '../../domain/nomenclator.js';
import type { PrismaClient } from '../../generated/prisma/client.js';

import type { NomenclatorRepository } from './nomenclator.repository.js';

export class NomenclatorPrismaRepository implements NomenclatorRepository {
  constructor(private readonly database: PrismaClient) {}

  list(): Promise<NomenclatorEntry[]> {
    return this.database.nomenclator.findMany({
      select: { group: true, value: true, code: true, text: true, position: true },
      orderBy: [{ group: 'asc' }, { position: 'asc' }],
    });
  }

  async addMissing(entries: readonly NomenclatorEntry[]): Promise<number> {
    const existing = await this.database.nomenclator.findMany({
      select: { group: true, code: true },
    });
    // skipDuplicates: two API instances starting together may add the same rows.
    const { count } = await this.database.nomenclator.createMany({
      data: missingNomenclators(existing, entries),
      skipDuplicates: true,
    });
    return count;
  }
}
