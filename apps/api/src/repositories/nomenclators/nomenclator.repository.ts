import type { NomenclatorEntry } from '../../domain/nomenclator.js';

export interface NomenclatorRepository {
  list(): Promise<NomenclatorEntry[]>;
  /** Adds the entries the table lacks, by group and code; returns how many it added. */
  addMissing(entries: readonly NomenclatorEntry[]): Promise<number>;
}
