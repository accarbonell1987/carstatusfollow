import type { ServiceType, ServiceTypeInput } from '../../domain/catalog.js';
import type { Page, PageQuery } from '../../domain/pagination.js';

/** Every method takes the shop first: no query exists without it. */
export interface ServiceTypeRepository {
  list(shopId: string, query: PageQuery): Promise<Page<ServiceType>>;
  findById(shopId: string, id: string): Promise<ServiceType | null>;
  /** Case-insensitive, so "Frenos" and "frenos" count as the same service. */
  isNameTaken(shopId: string, name: string, exceptId?: string): Promise<boolean>;
  create(shopId: string, input: ServiceTypeInput): Promise<ServiceType>;
  update(shopId: string, id: string, input: ServiceTypeInput): Promise<ServiceType | null>;
  delete(shopId: string, id: string): Promise<boolean>;
}
