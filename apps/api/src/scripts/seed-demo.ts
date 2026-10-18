/**
 * Seeds a realistic demo day so the dashboard and every list can be checked visually.
 *
 * Idempotent and scoped: it deletes only the rows that belong to demo customers (identified by
 * the `@demo.carstatus.local` email domain) of the target shop, then recreates them. Real rows
 * and other shops are never touched. Order and repair numbers are assigned by the same shop
 * counters the repositories use, so a later real order or repair never collides with demo data.
 *
 *   CARSTATUS_DATABASE_URL=… pnpm --filter @app/api db:seed:demo
 */
import 'dotenv/config';

import { z } from 'zod';

import { startOfDayIn } from '../domain/appointment.js';
import { addDays, calendarDateIn, type CalendarDate } from '../domain/maintenance.js';
import { lineTotalOf, totalsOf } from '../domain/service-order.js';
import { createPrismaClient } from '../lib/prisma.js';

const DemoSchema = z.object({
  CARSTATUS_DATABASE_URL: z.string().min(1),
  DEMO_SHOP_SLUG: z.string().min(1).default('mi-taller'),
});

/** Every demo customer carries this email domain; it is the only deletion marker. */
const DEMO_EMAIL_DOMAIN = '@demo.carstatus.local';

const toDateColumn = (date: CalendarDate): Date => new Date(`${date}T00:00:00.000Z`);

const atHour = (date: CalendarDate, timezone: string, hour: number, minute = 0): Date => {
  const start = startOfDayIn(date, timezone);
  return new Date(start.getTime() + hour * 60 * 60 * 1000 + minute * 60 * 1000);
};

/** A labor or part line written as a plain copy, like the repository stores after the form fills it in. */
function line(
  kind: 'labor' | 'part',
  description: string,
  quantity: number,
  unitPrice: number
) {
  return { kind, description, quantity, unitPrice, lineTotal: lineTotalOf({ quantity, unitPrice }) };
}

async function seed(): Promise<void> {
  const settings = DemoSchema.parse(process.env);
  const prisma = createPrismaClient(settings.CARSTATUS_DATABASE_URL);

  const shop = await prisma.shop.findUnique({ where: { slug: settings.DEMO_SHOP_SLUG } });
  if (!shop) {
    throw new Error(`Demo shop not found: "${settings.DEMO_SHOP_SLUG}". Run db:seed first.`);
  }
  const shopId = shop.id;
  const timezone = shop.timezone;
  const today = calendarDateIn(new Date(), timezone);
  const tomorrow = addDays(today, 1);

  // ─── Remove previous demo data, in dependency order, scoped to this shop ───
  const demoCustomers = await prisma.customer.findMany({
    where: { shopId, email: { endsWith: DEMO_EMAIL_DOMAIN } },
    select: { id: true },
  });
  const demoCustomerIds = demoCustomers.map(({ id }) => id);
  const demoVehicles = await prisma.vehicle.findMany({
    where: { shopId, customerId: { in: demoCustomerIds } },
    select: { id: true },
  });
  const demoVehicleIds = demoVehicles.map(({ id }) => id);

  await prisma.appointment.deleteMany({
    where: { shopId, customerId: { in: demoCustomerIds } },
  });
  await prisma.repairJob.deleteMany({
    where: { shopId, customerId: { in: demoCustomerIds } },
  });
  await prisma.serviceOrder.deleteMany({
    where: { shopId, customerId: { in: demoCustomerIds } },
  });
  await prisma.vehiclePhoto.deleteMany({
    where: { shopId, vehicleId: { in: demoVehicleIds } },
  });
  await prisma.vehicle.deleteMany({
    where: { shopId, customerId: { in: demoCustomerIds } },
  });
  await prisma.customer.deleteMany({ where: { id: { in: demoCustomerIds } } });

  // ─── Customers ───
  const customer = (input: {
    name: string;
    kind?: 'person' | 'company';
    phone?: string;
    email?: string;
  }) =>
    prisma.customer.create({
      data: {
        shopId,
        kind: input.kind ?? 'person',
        name: input.name,
        phone: input.phone ?? null,
        email: input.email ?? null,
        documentId: null,
        address: null,
        notes: null,
        notifyOptIn: true,
        marketingOptIn: false,
      },
    });

  const juan = await customer({
    name: 'Juan Pérez',
    phone: '+549 11 5555 0101',
    email: `juan.perez${DEMO_EMAIL_DOMAIN}`,
  });
  const maria = await customer({
    name: 'María González',
    phone: '+549 11 5555 0102',
    email: `maria.gonzalez${DEMO_EMAIL_DOMAIN}`,
  });
  const transportes = await customer({
    name: 'Transportes del Este SRL',
    kind: 'company',
    phone: '+549 21 555 0103',
    email: `flota${DEMO_EMAIL_DOMAIN}`,
  });
  const carlos = await customer({
    name: 'Carlos Benítez',
    phone: '+549 11 5555 0104',
    email: `carlos.benitez${DEMO_EMAIL_DOMAIN}`,
  });

  // ─── Vehicles (one photo each, as the domain requires) ───
  const vehicle = async (input: {
    customerId: string;
    type: 'car' | 'motorcycle' | 'truck' | 'van';
    make: string;
    model: string;
    year: number | null;
    plate: string;
    vin: string | null;
    currentOdometer: number;
    usageUnit?: 'km' | 'mi' | 'hours';
  }) => {
    const created = await prisma.vehicle.create({
      data: {
        shopId,
        customerId: input.customerId,
        type: input.type,
        make: input.make,
        model: input.model,
        year: input.year,
        plate: input.plate,
        vin: input.vin,
        color: null,
        usageUnit: input.usageUnit ?? 'km',
        currentOdometer: input.currentOdometer,
        notes: null,
      },
    });
    await prisma.vehiclePhoto.create({
      data: {
        shopId,
        vehicleId: created.id,
        storageKey: `shops/${shopId}/vehicles/${created.id}/demo.jpg`,
        contentType: 'image/jpeg',
        sizeBytes: 1200,
        caption: null,
        uploadedById: null,
      },
    });
    return created;
  };

  const corolla = await vehicle({
    customerId: juan.id,
    type: 'car',
    make: 'Toyota',
    model: 'Corolla',
    year: 2020,
    plate: 'ABC123',
    vin: '9BRK32Z00R1234567',
    currentOdometer: 45_000,
  });
  const ranger = await vehicle({
    customerId: juan.id,
    type: 'truck',
    make: 'Ford',
    model: 'Ranger',
    year: 2019,
    plate: 'DEF456',
    vin: null,
    currentOdometer: 88_000,
  });
  const cb190 = await vehicle({
    customerId: maria.id,
    type: 'motorcycle',
    make: 'Honda',
    model: 'CB190',
    year: 2021,
    plate: 'MOTO01',
    vin: null,
    currentOdometer: 12_000,
  });
  const scania = await vehicle({
    customerId: transportes.id,
    type: 'truck',
    make: 'Scania',
    model: 'R450',
    year: 2022,
    plate: 'CAM001',
    vin: 'YS2R4X20009876543',
    currentOdometer: 150_000,
  });
  const gol = await vehicle({
    customerId: carlos.id,
    type: 'car',
    make: 'Volkswagen',
    model: 'Gol',
    year: 2018,
    plate: 'GHI789',
    vin: null,
    currentOdometer: 90_000,
  });
  const kangoo = await vehicle({
    customerId: maria.id,
    type: 'van',
    make: 'Renault',
    model: 'Kangoo',
    year: 2020,
    plate: 'JKL012',
    vin: null,
    currentOdometer: 60_000,
  });

  // ─── Orders, numbered by the shop counter like the repository does ───
  const openOrder = async (input: {
    vehicleId: string;
    customerId: string;
    status: 'received' | 'in_progress' | 'waiting_parts' | 'finished' | 'delivered' | 'cancelled';
    complaint: string;
    openedDaysAgo: number;
    lines: ReturnType<typeof line>[];
    tax?: number;
  }) => {
    const openedAt = new Date(Date.now() - input.openedDaysAgo * 24 * 60 * 60 * 1000);
    const tax = input.tax ?? 0;
    const { subtotal, total } = totalsOf(input.lines, tax);
    return prisma.$transaction(async (transaction) => {
      const { orderCounter } = await transaction.shop.update({
        where: { id: shopId },
        data: { orderCounter: { increment: 1 } },
        select: { orderCounter: true },
      });
      const order = await transaction.serviceOrder.create({
        data: {
          shopId,
          number: orderCounter,
          vehicleId: input.vehicleId,
          customerId: input.customerId,
          status: input.status,
          odometerIn: null,
          complaint: input.complaint,
          diagnosis: null,
          notes: null,
          subtotal,
          tax,
          total,
          openedAt,
          finishedAt: input.status === 'finished' || input.status === 'delivered' ? openedAt : null,
          deliveredAt: input.status === 'delivered' ? openedAt : null,
        },
      });
      await transaction.serviceOrderItem.createMany({
        data: input.lines.map((item) => ({ ...item, shopId, serviceOrderId: order.id })),
      });
      return order;
    });
  };

  await openOrder({
    vehicleId: corolla.id,
    customerId: juan.id,
    status: 'received',
    complaint: 'Cambio de aceite y filtros',
    openedDaysAgo: 0,
    lines: [line('labor', 'Service de mantenimiento', 1, 12_000), line('part', 'Filtro de aceite', 1, 8_500)],
  });
  await openOrder({
    vehicleId: gol.id,
    customerId: carlos.id,
    status: 'received',
    complaint: 'Ruido en el tren delantero',
    openedDaysAgo: 1,
    lines: [line('labor', 'Diagnóstico de suspensión', 1, 9_000)],
  });

  const inProgressA = await openOrder({
    vehicleId: ranger.id,
    customerId: juan.id,
    status: 'in_progress',
    complaint: 'Cambio de pastillas de freno delanteras',
    openedDaysAgo: 2,
    lines: [line('part', 'Pastillas de freno', 1, 18_000), line('labor', 'Mano de obra frenos', 1, 10_000)],
  });
  await openOrder({
    vehicleId: cb190.id,
    customerId: maria.id,
    status: 'in_progress',
    complaint: 'Service de los 12.000 km',
    openedDaysAgo: 2,
    lines: [line('labor', 'Service moto', 1, 11_000), line('part', 'Bujía', 1, 4_500)],
  });

  const waitingA = await openOrder({
    vehicleId: scania.id,
    customerId: transportes.id,
    status: 'waiting_parts',
    complaint: 'Cambio de embrague',
    openedDaysAgo: 4,
    lines: [line('part', 'Kit de embrague', 1, 120_000), line('labor', 'Mano de obra embrague', 1, 40_000)],
  });
  const waitingB = await openOrder({
    vehicleId: kangoo.id,
    customerId: maria.id,
    status: 'waiting_parts',
    complaint: 'Reemplazo de correa de distribución',
    openedDaysAgo: 5,
    lines: [line('part', 'Correa de distribución', 1, 22_000), line('labor', 'Mano de obra distribución', 1, 25_000)],
  });

  const finishedA = await openOrder({
    vehicleId: corolla.id,
    customerId: juan.id,
    status: 'finished',
    complaint: 'Alineación y balanceo',
    openedDaysAgo: 6,
    lines: [line('labor', 'Alineación y balanceo', 1, 15_000)],
  });
  await openOrder({
    vehicleId: gol.id,
    customerId: carlos.id,
    status: 'finished',
    complaint: 'Cambio de batería',
    openedDaysAgo: 6,
    lines: [line('part', 'Batería 60Ah', 1, 55_000), line('labor', 'Instalación', 1, 5_000)],
  });

  await openOrder({
    vehicleId: ranger.id,
    customerId: juan.id,
    status: 'delivered',
    complaint: 'Revisión general pre-viaje',
    openedDaysAgo: 9,
    lines: [line('labor', 'Revisión general', 1, 20_000)],
  });
  await openOrder({
    vehicleId: cb190.id,
    customerId: maria.id,
    status: 'cancelled',
    complaint: 'Cotización de cubierta',
    openedDaysAgo: 8,
    lines: [line('part', 'Cubierta 100/90', 1, 30_000)],
  });

  // ─── Repairs, numbered by the shop counter; status and progress stay derived ───
  const openRepair = async (input: {
    vehicleId: string;
    customerId: string;
    title: string;
    summary: string | null;
    estimatedEndDate: CalendarDate | null;
    holdReason: string | null;
    stages: {
      title: string;
      customerNote: string | null;
      isExternal: boolean;
      estimatedAmount: number | null;
      serviceOrderId?: string | null;
    }[];
  }) =>
    prisma.$transaction(async (transaction) => {
      const { repairJobCounter } = await transaction.shop.update({
        where: { id: shopId },
        data: { repairJobCounter: { increment: 1 } },
        select: { repairJobCounter: true },
      });
      return transaction.repairJob.create({
        data: {
          shopId,
          number: repairJobCounter,
          vehicleId: input.vehicleId,
          customerId: input.customerId,
          title: input.title,
          summary: input.summary,
          estimatedEndDate: input.estimatedEndDate ? toDateColumn(input.estimatedEndDate) : null,
          areCostsVisible: true,
          holdReason: input.holdReason,
          cancelledAt: null,
          startedAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000),
          stages: {
            create: input.stages.map((stage, position) => ({
              shopId,
              position,
              title: stage.title,
              customerNote: stage.customerNote,
              isExternal: stage.isExternal,
              estimatedAmount: stage.estimatedAmount,
              estimatedEndDate: null,
              isSkipped: false,
              serviceOrderId: stage.serviceOrderId ?? null,
            })),
          },
        },
      });
    });

  // Active repair with progress: one stage done, one in progress, one pending.
  await openRepair({
    vehicleId: scania.id,
    customerId: transportes.id,
    title: 'Reconstrucción de caja de cambios',
    summary: 'La caja pierde aceite y salta la tercera. Se desarma, rectifica y rearma.',
    estimatedEndDate: addDays(today, 12),
    holdReason: null,
    stages: [
      {
        title: 'Desarme y diagnóstico',
        customerNote: 'Bajamos la caja y medimos desgaste.',
        isExternal: false,
        estimatedAmount: 50_000,
        serviceOrderId: finishedA.id,
      },
      {
        title: 'Rectificación de engranajes',
        customerNote: 'Se envían a taller de precisión.',
        isExternal: true,
        estimatedAmount: 180_000,
        serviceOrderId: inProgressA.id,
      },
      {
        title: 'Armado y prueba',
        customerNote: 'Se arma, se carga aceite y se prueba en ruta.',
        isExternal: false,
        estimatedAmount: 70_000,
        serviceOrderId: null,
      },
    ],
  });

  // Paused repair: a hold reason shows it in the attention list.
  await openRepair({
    vehicleId: kangoo.id,
    customerId: maria.id,
    title: 'Reparación de motor',
    summary: 'Recalentó y hay que rectificar la tapa.',
    estimatedEndDate: addDays(today, 20),
    holdReason: 'Esperando aprobación del seguro',
    stages: [
      {
        title: 'Rectificación de tapa',
        customerNote: null,
        isExternal: true,
        estimatedAmount: 120_000,
        serviceOrderId: waitingA.id,
      },
      {
        title: 'Armado',
        customerNote: null,
        isExternal: false,
        estimatedAmount: 60_000,
        serviceOrderId: null,
      },
    ],
  });

  // Overdue repair: its estimated date is already past and work is still open.
  await openRepair({
    vehicleId: gol.id,
    customerId: carlos.id,
    title: 'Cambio de embrague',
    summary: 'El embrague patina y hay que reemplazarlo.',
    estimatedEndDate: addDays(today, -2),
    holdReason: null,
    stages: [
      {
        title: 'Reemplazo de embrague',
        customerNote: null,
        isExternal: false,
        estimatedAmount: 130_000,
        serviceOrderId: waitingB.id,
      },
      {
        title: 'Prueba en ruta',
        customerNote: null,
        isExternal: false,
        estimatedAmount: 20_000,
        serviceOrderId: null,
      },
    ],
  });

  // ─── Appointments: pending requests, today's agenda, and a future confirmation ───
  const appointment = (input: {
    customerId: string;
    vehicleId: string;
    reason: string | null;
    status: 'requested' | 'confirmed';
    preferredDate: CalendarDate;
    scheduledAt?: Date | null;
  }) =>
    prisma.appointment.create({
      data: {
        shopId,
        customerId: input.customerId,
        vehicleId: input.vehicleId,
        serviceTypeId: null,
        status: input.status,
        reason: input.reason,
        preferredDate: toDateColumn(input.preferredDate),
        preferredSlot: 'morning',
        scheduledAt: input.scheduledAt ?? null,
        shopMessage: null,
      },
    });

  await appointment({
    customerId: carlos.id,
    vehicleId: gol.id,
    reason: 'Cambio de aceite',
    status: 'requested',
    preferredDate: tomorrow,
  });
  await appointment({
    customerId: maria.id,
    vehicleId: cb190.id,
    reason: 'Service de moto',
    status: 'requested',
    preferredDate: addDays(today, 2),
  });
  await appointment({
    customerId: juan.id,
    vehicleId: corolla.id,
    reason: 'Revisión de frenos',
    status: 'requested',
    preferredDate: addDays(today, 3),
  });

  await appointment({
    customerId: juan.id,
    vehicleId: ranger.id,
    reason: 'Cambio de pastillas',
    status: 'confirmed',
    preferredDate: today,
    scheduledAt: atHour(today, timezone, 9),
  });
  await appointment({
    customerId: transportes.id,
    vehicleId: scania.id,
    reason: 'Alineación',
    status: 'confirmed',
    preferredDate: today,
    scheduledAt: atHour(today, timezone, 11, 30),
  });
  await appointment({
    customerId: maria.id,
    vehicleId: kangoo.id,
    reason: 'Distribución',
    status: 'confirmed',
    preferredDate: tomorrow,
    scheduledAt: atHour(tomorrow, timezone, 10),
  });

  await prisma.$disconnect();

  console.log(
    `Demo data seeded for "${shop.name}": 4 customers, 6 vehicles, 10 orders, 3 repairs, 6 appointments.`
  );
}

await seed();
