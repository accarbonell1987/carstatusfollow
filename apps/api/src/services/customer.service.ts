import type { Customer, CustomerInput, CustomerQuery } from '../domain/customer.js';
import type { Page, PageQuery } from '../domain/pagination.js';
import { CustomerHasOrdersError, CustomerHasVehiclesError, NotFoundError } from '../errors.js';
import { blankToNull } from '../lib/text.js';
import type { CustomerRepository } from '../repositories/customers/index.js';
import type { ServiceOrderRepository } from '../repositories/service-orders/index.js';

export class CustomerService {
  constructor(
    private readonly repository: CustomerRepository,
    private readonly orders: Pick<ServiceOrderRepository, 'hasOrdersFor'>
  ) {}

  list(shopId: string, query: PageQuery & CustomerQuery): Promise<Page<Customer>> {
    return this.repository.list(shopId, query);
  }

  async get(shopId: string, id: string): Promise<Customer> {
    const customer = await this.repository.findById(shopId, id);
    if (!customer) {
      throw new NotFoundError('Customer', id);
    }
    return customer;
  }

  create(shopId: string, input: CustomerInput): Promise<Customer> {
    return this.repository.create(shopId, normalizeCustomer(input));
  }

  async update(shopId: string, id: string, changes: Partial<CustomerInput>): Promise<Customer> {
    const current = await this.get(shopId, id);
    const updated = await this.repository.update(
      shopId,
      id,
      normalizeCustomer({ ...toInput(current), ...changes })
    );
    if (!updated) {
      throw new NotFoundError('Customer', id);
    }
    return updated;
  }

  /** Refuses while the customer owns vehicles or orders: deleting never takes history along. */
  async delete(shopId: string, id: string): Promise<void> {
    const customer = await this.get(shopId, id);
    if (customer.vehicleCount > 0) {
      throw new CustomerHasVehiclesError();
    }
    if (await this.orders.hasOrdersFor(shopId, { customerId: id })) {
      throw new CustomerHasOrdersError();
    }
    await this.repository.delete(shopId, id);
  }
}

function toInput({
  kind,
  name,
  documentId,
  phone,
  email,
  address,
  notes,
  notifyOptIn,
  marketingOptIn,
}: Customer): CustomerInput {
  return { kind, name, documentId, phone, email, address, notes, notifyOptIn, marketingOptIn };
}

function normalizeCustomer(input: CustomerInput): CustomerInput {
  return {
    ...input,
    name: input.name.trim(),
    documentId: blankToNull(input.documentId),
    phone: blankToNull(input.phone),
    email: blankToNull(input.email)?.toLowerCase() ?? null,
    address: blankToNull(input.address),
    notes: blankToNull(input.notes),
  };
}
