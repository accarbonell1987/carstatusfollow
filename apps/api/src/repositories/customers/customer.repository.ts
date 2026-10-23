import type { Customer, CustomerInput, CustomerQuery } from '../../domain/customer.js';
import type { Page, PageQuery } from '../../domain/pagination.js';

/** Every method takes the shop first: no query exists without it. */
export interface CustomerRepository {
  list(shopId: string, query: PageQuery & CustomerQuery): Promise<Page<Customer>>;
  findById(shopId: string, id: string): Promise<Customer | null>;
  create(shopId: string, input: CustomerInput): Promise<Customer>;
  update(shopId: string, id: string, input: CustomerInput): Promise<Customer | null>;
  delete(shopId: string, id: string): Promise<boolean>;
}
