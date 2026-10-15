import { serve } from '@hono/node-server';

import { createApp } from './app.js';
import { config } from './config.js';
import { createPrismaClient } from './lib/prisma.js';
import { AuthPrismaRepository } from './repositories/auth/index.js';
import { CustomerPrismaRepository } from './repositories/customers/index.js';
import { PartPrismaRepository } from './repositories/parts/index.js';
import { ServiceOrderPrismaRepository } from './repositories/service-orders/index.js';
import { ServiceTypePrismaRepository } from './repositories/service-types/index.js';
import { VehiclePrismaRepository } from './repositories/vehicles/index.js';
import { AuthService } from './services/auth.service.js';
import { CustomerService } from './services/customer.service.js';
import { PartService } from './services/part.service.js';
import { ServiceOrderService } from './services/service-order.service.js';
import { ServiceTypeService } from './services/service-type.service.js';
import { VehicleService } from './services/vehicle.service.js';

// Composition root: the only place that knows which implementations are wired together.
const prisma = createPrismaClient(config.CARSTATUS_DATABASE_URL);

const authService = new AuthService(new AuthPrismaRepository(prisma), {
  accessTokenTtlSeconds: config.ACCESS_TOKEN_TTL_SECONDS,
  refreshTokenTtlDays: config.REFRESH_TOKEN_TTL_DAYS,
});

const customerRepository = new CustomerPrismaRepository(prisma);
const vehicleRepository = new VehiclePrismaRepository(prisma);
const serviceTypeRepository = new ServiceTypePrismaRepository(prisma);
const partRepository = new PartPrismaRepository(prisma);
const serviceOrderRepository = new ServiceOrderPrismaRepository(prisma);

const app = createApp({
  authService,
  customerService: new CustomerService(customerRepository, serviceOrderRepository),
  vehicleService: new VehicleService(vehicleRepository, customerRepository, serviceOrderRepository),
  serviceTypeService: new ServiceTypeService(serviceTypeRepository),
  partService: new PartService(partRepository),
  serviceOrderService: new ServiceOrderService(serviceOrderRepository, {
    vehicles: vehicleRepository,
    serviceTypes: serviceTypeRepository,
    parts: partRepository,
  }),
  corsOrigin: config.CORS_ORIGIN,
});

serve({ fetch: app.fetch, port: config.PORT });
console.log(`Server running on port ${String(config.PORT)}`);
console.log(`API docs: http://localhost:${String(config.PORT)}/docs`);
