import type { Page, PageQuery } from '../../domain/pagination.js';
import type { RepairTemplate, RepairTemplateInput } from '../../domain/repair-template.js';

/** Every method takes the shop first: no query exists without it. */
export interface RepairTemplateRepository {
  /** By name; the search matches the name or any stage title. */
  list(shopId: string, query: PageQuery): Promise<Page<RepairTemplate>>;
  findById(shopId: string, id: string): Promise<RepairTemplate | null>;
  /** Case-insensitive, so "Cigüeñal" and "cigüeñal" count as the same template. */
  isNameTaken(shopId: string, name: string, exceptId?: string): Promise<boolean>;
  create(shopId: string, input: RepairTemplateInput): Promise<RepairTemplate>;
  /** Replaces the stages as a whole, in the order given. */
  update(shopId: string, id: string, input: RepairTemplateInput): Promise<RepairTemplate | null>;
  delete(shopId: string, id: string): Promise<boolean>;
}
