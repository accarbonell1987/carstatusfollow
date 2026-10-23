import {
  customerActivityOf,
  NO_CUSTOMER_ACTIVITY,
  type Customer,
  type CustomerInput,
  type CustomerQuery,
  type CustomerVisit,
} from '../../domain/customer.js';
import type { Page, PageQuery } from '../../domain/pagination.js';

import type { CustomerRepository } from './customer.repository.js';

export interface StoredCustomer extends Customer {
  shopId: string;
}

/**
 * In-memory implementation for tests. `vehicleCount` is set by the test when it matters; the
 * orders and portal use come through the lookups, as the database would join them.
 */
export class CustomerInMemoryRepository implements CustomerRepository {
  customers: StoredCustomer[] = [];
  private nextId = 1;

  /** Set after construction: the order and portal repositories are built after this one. */
  visitsOf: (shopId: string, customerId: string) => CustomerVisit[] = () => [];
  hasUsedPortal: (shopId: string, customerId: string) => boolean = () => false;

  list(
    shopId: string,
    {
      page,
      pageSize,
      search,
      kind,
      inShop,
      noEmailNotices,
      noPortal,
      unreachable,
    }: PageQuery & CustomerQuery
  ): Promise<Page<Customer>> {
    const needle = search?.toLowerCase();
    const matches = this.customers
      .filter((customer) => customer.shopId === shopId)
      .map((customer) => this.withActivity(customer))
      .filter((customer) => !kind || customer.kind === kind)
      .filter((customer) => !inShop || customer.activity.ordersInShop > 0)
      .filter((customer) => !noEmailNotices || customer.email === null || !customer.notifyOptIn)
      .filter((customer) => !noPortal || !customer.activity.hasUsedPortal)
      .filter((customer) => !unreachable || (customer.phone === null && customer.email === null))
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
    return Promise.resolve(found ? toCustomer(this.withActivity(found)) : null);
  }

  create(shopId: string, input: CustomerInput): Promise<Customer> {
    const now = new Date();
    const customer: StoredCustomer = {
      ...input,
      id: `customer-${String(this.nextId++)}`,
      shopId,
      vehicleCount: 0,
      activity: NO_CUSTOMER_ACTIVITY,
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
    return Promise.resolve(toCustomer(this.withActivity(found)));
  }

  delete(shopId: string, id: string): Promise<boolean> {
    const before = this.customers.length;
    this.customers = this.customers.filter(
      (customer) => !(customer.shopId === shopId && customer.id === id)
    );
    return Promise.resolve(this.customers.length < before);
  }

  private withActivity(customer: StoredCustomer): StoredCustomer {
    return {
      ...customer,
      activity: customerActivityOf(
        this.visitsOf(customer.shopId, customer.id),
        this.hasUsedPortal(customer.shopId, customer.id)
      ),
    };
  }

  private find(shopId: string, id: string): StoredCustomer | undefined {
    return this.customers.find((customer) => customer.shopId === shopId && customer.id === id);
  }
}

function toCustomer({ shopId: _shopId, ...customer }: StoredCustomer): Customer {
  return { ...customer };
}
