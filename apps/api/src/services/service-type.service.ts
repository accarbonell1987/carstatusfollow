import type { ServiceType, ServiceTypeInput } from '../domain/catalog.js';
import type { Page, PageQuery } from '../domain/pagination.js';
import { NotFoundError, ServiceTypeNameTakenError } from '../errors.js';
import { blankToNull } from '../lib/text.js';
import type { ServiceTypeRepository } from '../repositories/service-types/index.js';

export class ServiceTypeService {
  constructor(private readonly repository: ServiceTypeRepository) {}

  list(shopId: string, query: PageQuery): Promise<Page<ServiceType>> {
    return this.repository.list(shopId, query);
  }

  async get(shopId: string, id: string): Promise<ServiceType> {
    const serviceType = await this.repository.findById(shopId, id);
    if (!serviceType) {
      throw new NotFoundError('ServiceType', id);
    }
    return serviceType;
  }

  async create(shopId: string, input: ServiceTypeInput): Promise<ServiceType> {
    const normalized = normalizeServiceType(input);
    await this.assertNameFree(shopId, normalized.name);
    return this.repository.create(shopId, normalized);
  }

  async update(
    shopId: string,
    id: string,
    changes: Partial<ServiceTypeInput>
  ): Promise<ServiceType> {
    const { name, description, defaultLaborPrice } = await this.get(shopId, id);
    const normalized = normalizeServiceType({ name, description, defaultLaborPrice, ...changes });
    await this.assertNameFree(shopId, normalized.name, id);
    const updated = await this.repository.update(shopId, id, normalized);
    if (!updated) {
      throw new NotFoundError('ServiceType', id);
    }
    return updated;
  }

  async delete(shopId: string, id: string): Promise<void> {
    if (!(await this.repository.delete(shopId, id))) {
      throw new NotFoundError('ServiceType', id);
    }
  }

  private async assertNameFree(shopId: string, name: string, exceptId?: string): Promise<void> {
    if (await this.repository.isNameTaken(shopId, name, exceptId)) {
      throw new ServiceTypeNameTakenError(name);
    }
  }
}

function normalizeServiceType(input: ServiceTypeInput): ServiceTypeInput {
  return {
    ...input,
    name: input.name.trim(),
    description: blankToNull(input.description),
  };
}
