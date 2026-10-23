import type { Page, PageQuery } from '../domain/pagination.js';
import type { PhotoUpload } from '../domain/photo.js';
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

import type { MaintenanceDueService } from './maintenance-due.service.js';
import type { StaffNotificationService } from './staff-notification.service.js';
import type { VehiclePhotoService } from './vehicle-photo.service.js';

export class VehicleService {
  constructor(
    private readonly repository: VehicleRepository,
    private readonly customers: Pick<CustomerRepository, 'findById'>,
    private readonly orders: Pick<ServiceOrderRepository, 'hasOrdersFor'>,
    private readonly photos: Pick<
      VehiclePhotoService,
      'assertRegistrationPhotos' | 'addAll' | 'removeAllFor'
    >,
    /** The owners hear about every new vehicle. */
    private readonly staff: Pick<StaffNotificationService, 'vehicleRegistered'>,
    /** Which vehicles are on the maintenance call list, for the "service due" filter. */
    private readonly dues: Pick<MaintenanceDueService, 'vehicleIdsNeedingService'>
  ) {}

  async list(
    shopId: string,
    { serviceDue, ...query }: PageQuery & VehicleQuery
  ): Promise<Page<Vehicle>> {
    if (!serviceDue) {
      return this.repository.list(shopId, query);
    }
    const ids = await this.dues.vehicleIdsNeedingService(shopId);
    return this.repository.list(shopId, { ...query, ids });
  }

  async get(shopId: string, id: string): Promise<Vehicle> {
    const vehicle = await this.repository.findById(shopId, id);
    if (!vehicle) {
      throw new NotFoundError('Vehicle', id);
    }
    return vehicle;
  }

  /**
   * A vehicle is registered with its photos, all or nothing: every file is checked before the
   * vehicle is written, and if storing one fails the vehicle and the photos already stored
   * are removed, so no vehicle is ever left without a photo.
   */
  async create(
    shopId: string,
    input: VehicleInput,
    photos: PhotoUpload[],
    registeredById: string
  ): Promise<Vehicle> {
    this.photos.assertRegistrationPhotos(photos);
    const normalized = normalizeVehicle(input);
    await this.assertWritable(shopId, normalized);
    const vehicle = await this.repository.create(shopId, normalized);
    try {
      await this.photos.addAll(shopId, vehicle.id, photos);
    } catch (error) {
      await this.discard(shopId, vehicle.id);
      throw error;
    }
    // The vehicle stands even when the owners' email cannot go out.
    await this.staff
      .vehicleRegistered(shopId, vehicle, registeredById, photos.length)
      .catch((error: unknown) => {
        console.error(`Could not tell the owners about vehicle ${vehicle.id}:`, error);
      });
    return vehicle;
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
    await this.photos.removeAllFor(shopId, id);
    const isDeleted = await this.repository.delete(shopId, id);
    if (!isDeleted) {
      throw new NotFoundError('Vehicle', id);
    }
  }

  /** Undoes a registration whose photos could not be stored. */
  private async discard(shopId: string, id: string): Promise<void> {
    // The upload error is the one worth reporting. A file left behind costs a few bytes; a
    // vehicle left behind without photos breaks the rule this method protects.
    await this.photos.removeAllFor(shopId, id).catch(() => undefined);
    await this.repository.delete(shopId, id);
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
