import {
  currentOrderStatuses,
  portalOrderStatuses,
  toCurrentRepair,
  toPortalRepair,
  type PortalContext,
  type PortalOrder,
  type PortalOverview,
  type PortalRepair,
  type PortalVehicle,
  type PortalVehicleDetail,
} from '../domain/portal.js';
import { describeRepairJob } from '../domain/repair-job.js';
import type { ServiceOrder } from '../domain/service-order.js';
import type { Vehicle } from '../domain/vehicle.js';
import { NotFoundError } from '../errors.js';
import type { CustomerRepository } from '../repositories/customers/index.js';
import type { RepairJobRepository } from '../repositories/repair-jobs/index.js';
import type { ServiceOrderRepository } from '../repositories/service-orders/index.js';
import type { ShopRepository } from '../repositories/shops/index.js';
import type { VehicleRepository } from '../repositories/vehicles/index.js';

import type { MaintenanceDueService } from './maintenance-due.service.js';
import type {
  ServiceOrderPhotoService,
  ServiceOrderPhotoView,
} from './service-order-photo.service.js';
import type { VehiclePhotoService, VehiclePhotoView } from './vehicle-photo.service.js';

/** A customer has far fewer vehicles, and a vehicle far fewer reminders, than this. */
const MAX_ITEMS = 100;

interface PortalDependencies {
  customers: Pick<CustomerRepository, 'findById'>;
  shops: Pick<ShopRepository, 'findProfile'>;
  vehicles: Pick<VehicleRepository, 'list' | 'findById'>;
  orders: Pick<ServiceOrderRepository, 'listForVehicle' | 'findById'>;
  repairJobs: Pick<RepairJobRepository, 'list'>;
  maintenance: Pick<MaintenanceDueService, 'list'>;
  photos: Pick<ServiceOrderPhotoService, 'list'>;
  vehiclePhotos: Pick<VehiclePhotoService, 'list' | 'coverUrls'>;
}

/**
 * What customers see in the portal: their own vehicles and their own visits. A vehicle bought
 * from someone else shows only the orders opened since it is theirs.
 */
export class PortalService {
  constructor(private readonly dependencies: PortalDependencies) {}

  async overview({ shopId, customerId }: PortalContext): Promise<PortalOverview> {
    const { customers, shops, vehicles } = this.dependencies;
    const [customer, shop, owned] = await Promise.all([
      customers.findById(shopId, customerId),
      shops.findProfile(shopId),
      vehicles.list(shopId, { customerId, page: 1, pageSize: MAX_ITEMS }),
    ]);
    if (!customer || !shop) {
      throw new NotFoundError('Customer', customerId);
    }
    const covers = await this.dependencies.vehiclePhotos.coverUrls(
      shopId,
      owned.data.map((vehicle) => vehicle.id)
    );
    return {
      shop: {
        name: shop.name,
        slogan: shop.slogan,
        address: shop.address,
        phone: shop.phone,
        email: shop.email,
        website: shop.website,
        location: shop.location,
        currency: shop.currency,
        logoUrl: shop.logoUrl,
      },
      customer: { name: customer.name },
      vehicles: await Promise.all(
        owned.data.map(async (vehicle) => {
          const [orders, repairs] = await Promise.all([
            this.ordersOf({ shopId, customerId }, vehicle.id),
            this.repairsOf({ shopId, customerId }, vehicle.id, 'open'),
          ]);
          return toPortalVehicle(vehicle, orders, repairs, covers.get(vehicle.id) ?? null);
        })
      ),
    };
  }

  async vehicle(context: PortalContext, vehicleId: string): Promise<PortalVehicleDetail> {
    const vehicle = await this.ownVehicle(context, vehicleId);
    const [orders, repairs, covers, upcoming] = await Promise.all([
      this.ordersOf(context, vehicleId),
      this.repairsOf(context, vehicleId),
      this.dependencies.vehiclePhotos.coverUrls(context.shopId, [vehicleId]),
      this.dependencies.maintenance.list(context.shopId, {
        view: 'all',
        vehicleId,
        page: 1,
        pageSize: MAX_ITEMS,
      }),
    ]);
    return {
      vehicle: toPortalVehicle(vehicle, orders, repairs, covers.get(vehicleId) ?? null),
      orders,
      repairs,
      upcoming: upcoming.data.map(
        ({ id, status, serviceType, dueOdometer, dueDate, distanceLeft, daysLeft }) => ({
          id,
          status,
          serviceType,
          dueOdometer,
          dueDate,
          distanceLeft,
          daysLeft,
        })
      ),
    };
  }

  async orderPhotos(context: PortalContext, orderId: string): Promise<ServiceOrderPhotoView[]> {
    const order = await this.dependencies.orders.findById(context.shopId, orderId);
    if (!order || !this.isOwnOrder(context, order)) {
      throw new NotFoundError('ServiceOrder', orderId);
    }
    // Ownership checked above; the vehicle must also still be theirs.
    await this.ownVehicle(context, order.vehicle.id);
    return this.dependencies.photos.list(context.shopId, orderId);
  }

  /** Pictures of the vehicle itself, the ones the shop took when it was registered. */
  async vehiclePhotos(context: PortalContext, vehicleId: string): Promise<VehiclePhotoView[]> {
    await this.ownVehicle(context, vehicleId);
    return this.dependencies.vehiclePhotos.list(context.shopId, vehicleId);
  }

  private async ownVehicle({ shopId, customerId }: PortalContext, vehicleId: string) {
    const vehicle = await this.dependencies.vehicles.findById(shopId, vehicleId);
    if (vehicle?.customerId !== customerId) {
      throw new NotFoundError('Vehicle', vehicleId);
    }
    return vehicle;
  }

  private async ordersOf(
    context: Pick<PortalContext, 'shopId' | 'customerId'>,
    vehicleId: string
  ): Promise<PortalOrder[]> {
    const orders = await this.dependencies.orders.listForVehicle(
      context.shopId,
      vehicleId,
      portalOrderStatuses
    );
    return orders.filter((order) => this.isOwnOrder(context, order)).map(toPortalOrder);
  }

  /** Newest first; only the ones this customer brought in, like their orders. */
  private async repairsOf(
    { shopId, customerId }: Pick<PortalContext, 'shopId' | 'customerId'>,
    vehicleId: string,
    status?: 'open'
  ): Promise<PortalRepair[]> {
    const page = await this.dependencies.repairJobs.list(shopId, {
      vehicleId,
      ...(status ? { status } : {}),
      page: 1,
      pageSize: MAX_ITEMS,
    });
    return page.data.flatMap((record) => {
      const repair = toPortalRepair(describeRepairJob(record), customerId);
      return repair ? [repair] : [];
    });
  }

  private isOwnOrder({ customerId }: Pick<PortalContext, 'customerId'>, order: ServiceOrder) {
    return order.customer.id === customerId && order.status !== 'cancelled';
  }
}

function toPortalOrder(order: ServiceOrder): PortalOrder {
  const { id, number, status, complaint, diagnosis, odometerIn, items } = order;
  const { subtotal, tax, total, openedAt, finishedAt, deliveredAt } = order;
  return {
    id,
    number,
    status,
    complaint,
    diagnosis,
    odometerIn,
    items,
    subtotal,
    tax,
    total,
    openedAt,
    finishedAt,
    deliveredAt,
  };
}

/**
 * `orders` and `repairs` newest first: the first repair still open is the current repair, and
 * the first order still in progress that is not one of its stages is the current visit. A
 * finished stage order would otherwise read "ready to pick up" while the repair goes on.
 */
function toPortalVehicle(
  vehicle: Vehicle,
  orders: PortalOrder[],
  repairs: PortalRepair[],
  coverPhotoUrl: string | null
): PortalVehicle {
  const currentRepair = repairs.find((repair) => repair.status !== 'finished');
  const stageOrderIds = new Set(
    repairs
      .filter((repair) => repair.status !== 'finished')
      .flatMap((repair) => repair.stages.flatMap((stage) => (stage.order ? [stage.order.id] : [])))
  );
  const current = orders.find(
    (order) => currentOrderStatuses.includes(order.status) && !stageOrderIds.has(order.id)
  );
  const { id, type, make, model, year, plate, usageUnit, currentOdometer } = vehicle;
  return {
    id,
    type,
    make,
    model,
    year,
    plate,
    usageUnit,
    currentOdometer,
    coverPhotoUrl,
    currentOrder: current
      ? {
          id: current.id,
          number: current.number,
          status: current.status,
          openedAt: current.openedAt,
        }
      : null,
    currentRepair: currentRepair ? toCurrentRepair(currentRepair) : null,
  };
}
