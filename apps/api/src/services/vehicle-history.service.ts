import type { DocumentFile } from '../documents/document-file.js';
import { renderVehicleHistoryPdf } from '../documents/vehicle-history-pdf.js';
import type { PlanModule } from '../domain/plan.js';
import {
  COMPLETED_ORDER_STATUSES,
  suppliesOf,
  TIMELINE_ORDER_STATUSES,
  totalsOf,
  type VehicleTimeline,
} from '../domain/vehicle-timeline.js';
import { NotFoundError } from '../errors.js';
import type { ServiceOrderIntakeRepository } from '../repositories/service-order-intakes/index.js';
import type { ServiceOrderRepository } from '../repositories/service-orders/index.js';
import type { ShopRepository } from '../repositories/shops/index.js';
import type { VehicleRepository } from '../repositories/vehicles/index.js';

import type { MaintenanceDueService } from './maintenance-due.service.js';
import type { RepairJobService } from './repair-job.service.js';

/** A vehicle has far fewer pending services, or repairs, than this. */
const MAX_UPCOMING = 100;
const MAX_REPAIRS = 100;

interface VehicleHistoryDependencies {
  vehicles: Pick<VehicleRepository, 'findById'>;
  orders: Pick<ServiceOrderRepository, 'listForVehicle'>;
  shops: ShopRepository;
  maintenance: Pick<MaintenanceDueService, 'list'>;
  intakes: Pick<ServiceOrderIntakeRepository, 'findForOrders'>;
  repairs: Pick<RepairJobService, 'list'>;
  now?: (() => Date) | undefined;
}

/** The vehicle's history: on screen for the shop, and as a document for its customer. */
export class VehicleHistoryService {
  constructor(private readonly dependencies: VehicleHistoryDependencies) {}

  /**
   * Every visit with its items and reception record, newest first, plus what the vehicle cost
   * and the parts it used. Repairs and reminders come only when the plan has them.
   */
  async timeline(
    shopId: string,
    vehicleId: string,
    modules: readonly PlanModule[]
  ): Promise<VehicleTimeline> {
    const { vehicles, orders, intakes, repairs, maintenance } = this.dependencies;
    if (!(await vehicles.findById(shopId, vehicleId))) {
      throw new NotFoundError('Vehicle', vehicleId);
    }
    const [history, repairPage, upcomingPage] = await Promise.all([
      orders.listForVehicle(shopId, vehicleId, TIMELINE_ORDER_STATUSES),
      modules.includes('repairs')
        ? repairs.list(shopId, { vehicleId, page: 1, pageSize: MAX_REPAIRS })
        : null,
      modules.includes('maintenance')
        ? maintenance.list(shopId, { view: 'all', vehicleId, page: 1, pageSize: MAX_UPCOMING })
        : null,
    ]);
    const intakeByOrder = await intakes.findForOrders(
      shopId,
      history.map((order) => order.id)
    );
    return {
      orders: history.map((order) => ({ ...order, intake: intakeByOrder.get(order.id) ?? null })),
      repairs: repairPage?.data ?? null,
      upcoming: upcomingPage?.data ?? null,
      totals: totalsOf(history),
      supplies: suppliesOf(history),
    };
  }

  async renderPdf(shopId: string, vehicleId: string): Promise<DocumentFile> {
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
      orders.listForVehicle(shopId, vehicleId, COMPLETED_ORDER_STATUSES),
      maintenance.list(shopId, { view: 'all', vehicleId, page: 1, pageSize: MAX_UPCOMING }),
    ]);
    const intakeByOrder = await this.dependencies.intakes.findForOrders(
      shopId,
      history.map((order) => order.id)
    );
    const content = await renderVehicleHistoryPdf({
      shop,
      vehicle,
      orders: history.map((order) => ({ ...order, intake: intakeByOrder.get(order.id) ?? null })),
      supplies: suppliesOf(history),
      upcoming: upcoming.data,
      generatedAt: now?.() ?? new Date(),
    });
    return { fileName: `historial-${vehicle.plate ?? vehicle.id}.pdf`, content };
  }
}
