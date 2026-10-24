import {
  DEFAULT_NOMENCLATORS,
  groupNomenclators,
  type NomenclatorGroup,
} from '../domain/nomenclator.js';
import type { NomenclatorRepository } from '../repositories/nomenclators/index.js';

/** The nomenclator table: the screens read it, and each start adds the rows a release added. */
export class NomenclatorService {
  constructor(private readonly repository: NomenclatorRepository) {}

  async list(): Promise<NomenclatorGroup[]> {
    return groupNomenclators(await this.repository.list());
  }

  importDefaults(): Promise<number> {
    return this.repository.addMissing(DEFAULT_NOMENCLATORS);
  }
}
