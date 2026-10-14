import type { Page, PageQuery } from '../domain/pagination.js';
import {
  normalizePlate,
  type Vehicle,
  type VehicleInput,
  type VehicleQuery,
} from '../domain/vehicle.js';
import { NotFoundError, PlateTakenError, VehicleHasOrdersError, VinTakenError } from '../errors.js';
import { blankToNull } from '../lib/text.js';
import type { CustomerRepository } from '../repositories/customers/index.js';
import type { ServiceOrderRepository } from '../repositories/service-orders/index.js';
import type { VehicleRepository } from '../repositories/vehicles/index.js';

export class VehicleService {
  constructor(
    private readonly repository: VehicleRepository,
    private readonly customers: Pick<CustomerRepository, 'findById'>,
    private readonly orders: Pick<ServiceOrderRepository, 'hasOrdersFor'>
  ) {}

  list(shopId: string, query: PageQuery & VehicleQuery): Promise<Page<Vehicle>> {
    return this.repository.list(shopId, query);
  }

  async get(shopId: string, id: string): Promise<Vehicle> {
    const vehicle = await this.repository.findById(shopId, id);
    if (!vehicle) {
      throw new NotFoundError('Vehicle', id);
    }
    return vehicle;
  }

  async create(shopId: string, input: VehicleInput): Promise<Vehicle> {
    const normalized = normalizeVehicle(input);
    await this.assertWritable(shopId, normalized);
    return this.repository.create(shopId, normalized);
  }

  async update(shopId: string, id: string, changes: Partial<VehicleInput>): Promise<Vehicle> {
    const current = await this.get(shopId, id);
    const normalized = normalizeVehicle({ ...toInput(current), ...changes });
    await this.assertWritable(shopId, normalized, id);
    const updated = await this.repository.update(shopId, id, normalized);
    if (!updated) {
      throw new NotFoundError('Vehicle', id);
    }
    return updated;
  }

  /** A vehicle with service orders keeps its history. */
  async delete(shopId: string, id: string): Promise<void> {
    if (await this.orders.hasOrdersFor(shopId, { vehicleId: id })) {
      throw new VehicleHasOrdersError();
    }
    const isDeleted = await this.repository.delete(shopId, id);
    if (!isDeleted) {
      throw new NotFoundError('Vehicle', id);
    }
  }

  /** The owner must be a customer of this shop, and plate and VIN must be free. */
  private async assertWritable(
    shopId: string,
    input: VehicleInput,
    exceptId?: string
  ): Promise<void> {
    if (!(await this.customers.findById(shopId, input.customerId))) {
      throw new NotFoundError('Customer', input.customerId);
    }
    const taken = await this.repository.findTakenIdentifier(shopId, input, exceptId);
    if (taken === 'plate' && input.plate) {
      throw new PlateTakenError(input.plate);
    }
    if (taken === 'vin' && input.vin) {
      throw new VinTakenError(input.vin);
    }
  }
}

function toInput(vehicle: Vehicle): VehicleInput {
  const {
    customerId,
    type,
    make,
    model,
    year,
    plate,
    vin,
    color,
    usageUnit,
    currentOdometer,
    notes,
  } = vehicle;
  return {
    customerId,
    type,
    make,
    model,
    year,
    plate,
    vin,
    color,
    usageUnit,
    currentOdometer,
    notes,
  };
}

function normalizeVehicle(input: VehicleInput): VehicleInput {
  const plate = blankToNull(input.plate);
  return {
    ...input,
    make: input.make.trim(),
    model: input.model.trim(),
    plate: plate ? normalizePlate(plate) : null,
    vin: blankToNull(input.vin)?.toUpperCase() ?? null,
    color: blankToNull(input.color),
    notes: blankToNull(input.notes),
  };
}
