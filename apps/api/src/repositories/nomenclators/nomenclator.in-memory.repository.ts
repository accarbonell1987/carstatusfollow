import { missingNomenclators, type NomenclatorEntry } from '../../domain/nomenclator.js';

import type { NomenclatorRepository } from './nomenclator.repository.js';

/** In-memory implementation for tests. */
export class NomenclatorInMemoryRepository implements NomenclatorRepository {
  rows: NomenclatorEntry[] = [];

  list(): Promise<NomenclatorEntry[]> {
    return Promise.resolve(this.rows.map((row) => ({ ...row })));
  }

  addMissing(entries: readonly NomenclatorEntry[]): Promise<number> {
    const missing = missingNomenclators(this.rows, entries);
    this.rows.push(...missing.map((entry) => ({ ...entry })));
    return Promise.resolve(missing.length);
  }
}
