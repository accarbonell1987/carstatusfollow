import { renderVehicleHistoryPdf } from '../documents/vehicle-history-pdf.js';
import { NotFoundError } from '../errors.js';
import type { ServiceOrderRepository } from '../repositories/service-orders/index.js';
import type { ShopRepository } from '../repositories/shops/index.js';
import type { VehicleRepository } from '../repositories/vehicles/index.js';

import type { MaintenanceDueService } from './maintenance-due.service.js';

/** A vehicle has far fewer pending services than this. */
const MAX_UPCOMING = 100;

interface VehicleHistoryDependencies {
  vehicles: Pick<VehicleRepository, 'findById'>;
  orders: Pick<ServiceOrderRepository, 'listForVehicle'>;
  shops: ShopRepository;
  maintenance: Pick<MaintenanceDueService, 'list'>;
  now?: (() => Date) | undefined;
}

export interface VehicleHistoryFile {
  fileName: string;
  content: Buffer;
}

/** The vehicle's history as a document the shop can hand to its customer. */
export class VehicleHistoryService {
  constructor(private readonly dependencies: VehicleHistoryDependencies) {}

  async renderPdf(shopId: string, vehicleId: string): Promise<VehicleHistoryFile> {
    const { vehicles, orders, shops, maintenance, now } = this.dependencies;
    const [vehicle, shop] = await Promise.all([
      vehicles.findById(shopId, vehicleId),
      shops.findProfile(shopId),
    ]);
    if (!vehicle) {
      throw new NotFoundError('Vehicle', vehicleId);
    }
    if (!shop) {
      throw new NotFoundError('Shop', shopId);
    }
    const [history, upcoming] = await Promise.all([
      orders.listForVehicle(shopId, vehicleId, ['finished', 'delivered']),
      maintenance.list(shopId, { view: 'all', vehicleId, page: 1, pageSize: MAX_UPCOMING }),
    ]);
    const content = await renderVehicleHistoryPdf({
      shop,
      vehicle,
      orders: history,
      upcoming: upcoming.data,
      generatedAt: now?.() ?? new Date(),
    });
    return { fileName: `historial-${vehicle.plate ?? vehicle.id}.pdf`, content };
  }
}
