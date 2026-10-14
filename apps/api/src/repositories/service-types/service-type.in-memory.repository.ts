import type { ServiceType, ServiceTypeInput } from '../../domain/catalog.js';
import type { Page, PageQuery } from '../../domain/pagination.js';

import type { ServiceTypeRepository } from './service-type.repository.js';

interface StoredServiceType extends ServiceType {
  shopId: string;
}

/** In-memory implementation for tests. */
export class ServiceTypeInMemoryRepository implements ServiceTypeRepository {
  private serviceTypes: StoredServiceType[] = [];
  private nextId = 1;

  list(shopId: string, { page, pageSize, search }: PageQuery): Promise<Page<ServiceType>> {
    const needle = search?.toLowerCase();
    const matches = this.serviceTypes
      .filter((serviceType) => serviceType.shopId === shopId)
      .filter(
        (serviceType) =>
          !needle ||
          [serviceType.name, serviceType.description].some((value) =>
            value?.toLowerCase().includes(needle)
          )
      )
      .sort((first, second) => first.name.localeCompare(second.name));
    const data = matches.slice((page - 1) * pageSize, page * pageSize).map(toServiceType);
    return Promise.resolve({ data, total: matches.length, page, pageSize });
  }

  findById(shopId: string, id: string): Promise<ServiceType | null> {
    const found = this.find(shopId, id);
    return Promise.resolve(found ? toServiceType(found) : null);
  }

  isNameTaken(shopId: string, name: string, exceptId?: string): Promise<boolean> {
    return Promise.resolve(
      this.serviceTypes.some(
        (serviceType) =>
          serviceType.shopId === shopId &&
          serviceType.id !== exceptId &&
          serviceType.name.toLowerCase() === name.toLowerCase()
      )
    );
  }

  create(shopId: string, input: ServiceTypeInput): Promise<ServiceType> {
    const now = new Date();
    const serviceType: StoredServiceType = {
      ...input,
      id: `service-type-${String(this.nextId++)}`,
      shopId,
      createdAt: now,
      updatedAt: now,
    };
    this.serviceTypes.push(serviceType);
    return Promise.resolve(toServiceType(serviceType));
  }

  update(shopId: string, id: string, input: ServiceTypeInput): Promise<ServiceType | null> {
    const found = this.find(shopId, id);
    if (!found) {
      return Promise.resolve(null);
    }
    Object.assign(found, input, { updatedAt: new Date() });
    return Promise.resolve(toServiceType(found));
  }

  delete(shopId: string, id: string): Promise<boolean> {
    const before = this.serviceTypes.length;
    this.serviceTypes = this.serviceTypes.filter(
      (serviceType) => !(serviceType.shopId === shopId && serviceType.id === id)
    );
    return Promise.resolve(this.serviceTypes.length < before);
  }

  private find(shopId: string, id: string): StoredServiceType | undefined {
    return this.serviceTypes.find(
      (serviceType) => serviceType.shopId === shopId && serviceType.id === id
    );
  }
}

function toServiceType({ shopId: _shopId, ...serviceType }: StoredServiceType): ServiceType {
  return { ...serviceType };
}
