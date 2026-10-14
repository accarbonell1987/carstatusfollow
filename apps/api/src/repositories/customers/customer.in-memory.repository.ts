import type { Customer, CustomerInput } from '../../domain/customer.js';
import type { Page, PageQuery } from '../../domain/pagination.js';

import type { CustomerRepository } from './customer.repository.js';

export interface StoredCustomer extends Customer {
  shopId: string;
}

/** In-memory implementation for tests. `vehicleCount` is set by the test when it matters. */
export class CustomerInMemoryRepository implements CustomerRepository {
  customers: StoredCustomer[] = [];
  private nextId = 1;

  list(shopId: string, { page, pageSize, search }: PageQuery): Promise<Page<Customer>> {
    const needle = search?.toLowerCase();
    const matches = this.customers
      .filter((customer) => customer.shopId === shopId)
      .filter(
        (customer) =>
          !needle ||
          [customer.name, customer.phone, customer.email, customer.documentId].some((value) =>
            value?.toLowerCase().includes(needle)
          )
      )
      .sort((first, second) => first.name.localeCompare(second.name));
    const data = matches.slice((page - 1) * pageSize, page * pageSize).map(toCustomer);
    return Promise.resolve({ data, total: matches.length, page, pageSize });
  }

  findById(shopId: string, id: string): Promise<Customer | null> {
    const found = this.find(shopId, id);
    return Promise.resolve(found ? toCustomer(found) : null);
  }

  create(shopId: string, input: CustomerInput): Promise<Customer> {
    const now = new Date();
    const customer: StoredCustomer = {
      ...input,
      id: `customer-${String(this.nextId++)}`,
      shopId,
      vehicleCount: 0,
      createdAt: now,
      updatedAt: now,
    };
    this.customers.push(customer);
    return Promise.resolve(toCustomer(customer));
  }

  update(shopId: string, id: string, input: CustomerInput): Promise<Customer | null> {
    const found = this.find(shopId, id);
    if (!found) {
      return Promise.resolve(null);
    }
    Object.assign(found, input, { updatedAt: new Date() });
    return Promise.resolve(toCustomer(found));
  }

  delete(shopId: string, id: string): Promise<boolean> {
    const before = this.customers.length;
    this.customers = this.customers.filter(
      (customer) => !(customer.shopId === shopId && customer.id === id)
    );
    return Promise.resolve(this.customers.length < before);
  }

  private find(shopId: string, id: string): StoredCustomer | undefined {
    return this.customers.find((customer) => customer.shopId === shopId && customer.id === id);
  }
}

function toCustomer({ shopId: _shopId, ...customer }: StoredCustomer): Customer {
  return { ...customer };
}
