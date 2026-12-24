import type {
  Appointment,
  AppointmentAnswer,
  AppointmentStatus,
  NewAppointment,
} from '../../domain/appointment.js';
import { foldAccents, phoneSearchDigits } from '../../domain/customer.js';
import type { Page } from '../../domain/pagination.js';
import { normalizePlate } from '../../domain/vehicle.js';
import type { Prisma, PrismaClient } from '../../generated/prisma/client.js';

import type { AppointmentListQuery, AppointmentRepository } from './appointment.repository.js';

const include = {
  customer: { select: { id: true, name: true, phone: true, email: true } },
  vehicle: { select: { id: true, make: true, model: true, plate: true } },
  serviceType: { select: { id: true, name: true } },
} as const;

type AppointmentRow = Prisma.AppointmentGetPayload<{ include: typeof include }>;

export class AppointmentPrismaRepository implements AppointmentRepository {
  constructor(private readonly database: PrismaClient) {}

  async list(
    shopId: string,
    { view, startOfToday, search, page, pageSize }: AppointmentListQuery
  ): Promise<Page<Appointment>> {
    const views: Record<
      AppointmentListQuery['view'],
      {
        where: Prisma.AppointmentWhereInput;
        orderBy: Prisma.AppointmentOrderByWithRelationInput[];
      }
    > = {
      pending: {
        where: { status: 'requested' },
        orderBy: [{ preferredDate: 'asc' }, { createdAt: 'asc' }],
      },
      upcoming: {
        where: { status: 'confirmed', scheduledAt: { gte: startOfToday } },
        orderBy: [{ scheduledAt: 'asc' }],
      },
      past: {
        where: {
          OR: [
            { status: { in: ['declined', 'cancelled'] } },
            { status: 'confirmed', scheduledAt: { lt: startOfToday } },
          ],
        },
        orderBy: [{ updatedAt: 'desc' }],
      },
    };
    const { where, orderBy } = views[view];
    const scoped = {
      ...where,
      shopId,
      ...(search ? { AND: { OR: await this.searchConditions(shopId, search) } } : {}),
    };
    const [rows, total] = await Promise.all([
      this.database.appointment.findMany({
        where: scoped,
        include,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.database.appointment.count({ where: scoped }),
    ]);
    return { data: rows.map(toAppointment), total, page, pageSize };
  }

  async listForCustomer(shopId: string, customerId: string, limit: number) {
    const rows = await this.database.appointment.findMany({
      where: { shopId, customerId },
      include,
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return rows.map(toAppointment);
  }

  countOpenForCustomer(shopId: string, customerId: string, startOfToday: Date) {
    return this.database.appointment.count({
      where: {
        shopId,
        customerId,
        OR: [{ status: 'requested' }, { status: 'confirmed', scheduledAt: { gte: startOfToday } }],
      },
    });
  }

  async findById(shopId: string, id: string): Promise<Appointment | null> {
    const row = await this.database.appointment.findFirst({ where: { id, shopId }, include });
    return row ? toAppointment(row) : null;
  }

  async create(shopId: string, input: NewAppointment): Promise<Appointment> {
    const row = await this.database.appointment.create({
      data: {
        ...input,
        shopId,
        preferredDate: new Date(`${input.preferredDate}T00:00:00.000Z`),
      },
      include,
    });
    return toAppointment(row);
  }

  async answer(
    shopId: string,
    id: string,
    from: readonly AppointmentStatus[],
    { status, scheduledAt, shopMessage }: AppointmentAnswer
  ): Promise<Appointment | null> {
    const { count } = await this.database.appointment.updateMany({
      where: { id, shopId, status: { in: [...from] } },
      data: {
        status,
        ...(scheduledAt === undefined ? {} : { scheduledAt }),
        ...(shopMessage === undefined ? {} : { shopMessage }),
      },
    });
    return count > 0 ? this.findById(shopId, id) : null;
  }

  private async searchConditions(
    shopId: string,
    search: string
  ): Promise<Prisma.AppointmentWhereInput[]> {
    const digits = phoneSearchDigits(search);
    // Prisma can neither ignore accents nor compare only the digits of a column. The name is
    // folded as foldAccents does it, and LIKE NULL matches nothing. Only customers with an
    // appointment: the ids travel as query parameters, which Postgres caps near 32,000.
    const customers = await this.database.$queryRaw<{ id: string }[]>`
      SELECT id FROM customers
      WHERE shop_id = ${shopId}
        AND EXISTS (SELECT 1 FROM appointments WHERE customer_id = customers.id)
        AND (
          strpos(
            lower(regexp_replace(normalize(name, NFD), '[\u0300-\u036f]', '', 'g')),
            ${foldAccents(search)}
          ) > 0
          OR regexp_replace(phone, '[^0-9]', '', 'g') LIKE ${digits === null ? null : `%${digits}%`}
        )`;
    const conditions: Prisma.AppointmentWhereInput[] = [
      { customerId: { in: customers.map((customer) => customer.id) } },
    ];
    const plate = normalizePlate(search);
    if (plate !== '') {
      conditions.push({ vehicle: { plate: { contains: plate } } });
    }
    return conditions;
  }
}

function toAppointment(row: AppointmentRow): Appointment {
  return {
    id: row.id,
    status: row.status,
    customer: row.customer,
    vehicle: row.vehicle,
    serviceType: row.serviceType,
    reason: row.reason,
    // DATE columns come back as midnight UTC.
    preferredDate: row.preferredDate.toISOString().slice(0, 10),
    preferredSlot: row.preferredSlot,
    scheduledAt: row.scheduledAt,
    shopMessage: row.shopMessage,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}
