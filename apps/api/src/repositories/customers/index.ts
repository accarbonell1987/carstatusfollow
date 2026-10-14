export type { CustomerRepository } from './customer.repository.js';
export { CustomerPrismaRepository } from './customer.prisma.repository.js';
export {
  CustomerInMemoryRepository,
  type StoredCustomer,
} from './customer.in-memory.repository.js';
