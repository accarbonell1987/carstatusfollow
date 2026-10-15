import { CustomerInMemoryRepository } from '../repositories/customers/index.js';
import { PartInMemoryRepository } from '../repositories/parts/index.js';
import { ServiceOrderPhotoInMemoryRepository } from '../repositories/service-order-photos/index.js';
import { ServiceOrderInMemoryRepository } from '../repositories/service-orders/index.js';
import { ServiceTypeInMemoryRepository } from '../repositories/service-types/index.js';
import { VehicleInMemoryRepository } from '../repositories/vehicles/index.js';
import { CustomerService } from '../services/customer.service.js';
import { PartService } from '../services/part.service.js';
import { ServiceOrderPhotoService } from '../services/service-order-photo.service.js';
import { ServiceOrderService } from '../services/service-order.service.js';
import { ServiceTypeService } from '../services/service-type.service.js';
import { VehicleService } from '../services/vehicle.service.js';
import { InMemoryPhotoStorage } from '../storage/index.js';

/**
 * Every domain service over in-memory repositories, wired the way index.ts wires the Prisma
 * ones. The repositories come back too, so tests can arrange data the API cannot.
 */
export function createInMemoryServices() {
  const customerRepository = new CustomerInMemoryRepository();
  const vehicleRepository = new VehicleInMemoryRepository((shopId, customerId) => {
    const owner = customerRepository.customers.find(
      (customer) => customer.shopId === shopId && customer.id === customerId
    );
    return owner ? { id: owner.id, name: owner.name, phone: owner.phone } : undefined;
  });
  const serviceTypeRepository = new ServiceTypeInMemoryRepository();
  const partRepository = new PartInMemoryRepository();
  const serviceOrderRepository = new ServiceOrderInMemoryRepository((shopId, input) => {
    const vehicle = vehicleRepository.vehicles.find(
      (stored) => stored.shopId === shopId && stored.id === input.vehicleId
    );
    const customer = customerRepository.customers.find(
      (stored) => stored.shopId === shopId && stored.id === input.customerId
    );
    if (!vehicle || !customer) {
      throw new Error('Test data: the order needs a vehicle and customer of the same shop');
    }
    return {
      vehicle: { id: vehicle.id, make: vehicle.make, model: vehicle.model, plate: vehicle.plate },
      customer: { id: customer.id, name: customer.name, phone: customer.phone },
    };
  });

  const photoRepository = new ServiceOrderPhotoInMemoryRepository();
  const photoStorage = new InMemoryPhotoStorage();
  const serviceOrderPhotoService = new ServiceOrderPhotoService(
    photoRepository,
    serviceOrderRepository,
    photoStorage
  );

  return {
    customerService: new CustomerService(customerRepository, serviceOrderRepository),
    vehicleService: new VehicleService(
      vehicleRepository,
      customerRepository,
      serviceOrderRepository
    ),
    serviceTypeService: new ServiceTypeService(serviceTypeRepository),
    partService: new PartService(partRepository),
    serviceOrderService: new ServiceOrderService(serviceOrderRepository, {
      vehicles: vehicleRepository,
      serviceTypes: serviceTypeRepository,
      parts: partRepository,
      photos: serviceOrderPhotoService,
    }),
    serviceOrderPhotoService,
    repositories: { customerRepository, vehicleRepository, photoRepository, photoStorage },
  };
}
