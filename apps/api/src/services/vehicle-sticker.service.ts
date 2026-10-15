import type { DocumentFile } from '../documents/document-file.js';
import { renderVehicleStickerPdf } from '../documents/vehicle-sticker-pdf.js';
import { NotFoundError } from '../errors.js';
import type { ShopRepository } from '../repositories/shops/index.js';
import type { VehicleRepository } from '../repositories/vehicles/index.js';

import type { PortalAccessService } from './portal-access.service.js';

interface VehicleStickerDependencies {
  vehicles: Pick<VehicleRepository, 'findById'>;
  shops: Pick<ShopRepository, 'findProfile'>;
  portal: Pick<PortalAccessService, 'stickerUrl'>;
}

/** The QR sticker that takes the vehicle's owner to the portal. */
export class VehicleStickerService {
  constructor(private readonly dependencies: VehicleStickerDependencies) {}

  async renderPdf(shopId: string, vehicleId: string): Promise<DocumentFile> {
    const { vehicles, shops, portal } = this.dependencies;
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
    const content = await renderVehicleStickerPdf({
      shopName: shop.name,
      vehicle,
      url: await portal.stickerUrl(shopId, vehicleId),
    });
    return { fileName: `etiqueta-${vehicle.plate ?? vehicle.id}.pdf`, content };
  }
}
