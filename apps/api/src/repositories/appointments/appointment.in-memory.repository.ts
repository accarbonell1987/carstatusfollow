import type {
  Appointment,
  AppointmentAnswer,
  AppointmentStatus,
  NewAppointment,
} from '../../domain/appointment.js';
import { foldAccents, phoneSearchDigits } from '../../domain/customer.js';
import type { Page } from '../../domain/pagination.js';
import { normalizePlate } from '../../domain/vehicle.js';

import type { AppointmentListQuery, AppointmentRepository } from './appointment.repository.js';

type Parties = Pick<Appointment, 'customer' | 'vehicle' | 'serviceType'>;

interface StoredAppointment extends Omit<Appointment, keyof Parties>, NewAppointment {
  shopId: string;
}

/**
 * In-memory implementation for tests. Customer, vehicle and service come from the callback
 * on every read, the way the database joins them.
 */
export class AppointmentInMemoryRepository implements AppointmentRepository {
  appointments: StoredAppointment[] = [];
  private nextId = 1;

  constructor(
    private readonly findParties: (shopId: string, input: NewAppointment) => Parties | null,
    private readonly now: () => Date = () => new Date()
  ) {}

  list(
    shopId: string,
    { view, startOfToday, search, page, pageSize }: AppointmentListQuery
  ): Promise<Page<Appointment>> {
    const isUpcoming = (stored: StoredAppointment) =>
      stored.status === 'confirmed' &&
      stored.scheduledAt !== null &&
      stored.scheduledAt >= startOfToday;
    const byView: Record<AppointmentListQuery['view'], (stored: StoredAppointment) => boolean> = {
      pending: (stored) => stored.status === 'requested',
      upcoming: isUpcoming,
      past: (stored) => stored.status !== 'requested' && !isUpcoming(stored),
    };
    const order: Record<
      AppointmentListQuery['view'],
      (first: StoredAppointment, second: StoredAppointment) => number
    > = {
      pending: (first, second) => first.preferredDate.localeCompare(second.preferredDate),
      upcoming: (first, second) =>
        (first.scheduledAt?.getTime() ?? 0) - (second.scheduledAt?.getTime() ?? 0),
      past: (first, second) => second.updatedAt.getTime() - first.updatedAt.getTime(),
    };
    const matches = this.appointments
      .filter((stored) => stored.shopId === shopId && byView[view](stored))
      .sort(order[view])
      .map(this.withParties)
      .filter((appointment) => !search || matchesSearch(appointment, search));
    return Promise.resolve({
      data: matches.slice((page - 1) * pageSize, page * pageSize),
      total: matches.length,
      page,
      pageSize,
    });
  }

  listForCustomer(shopId: string, customerId: string, limit: number): Promise<Appointment[]> {
    return Promise.resolve(
      this.appointments
        .filter((stored) => stored.shopId === shopId && stored.customerId === customerId)
        .reverse()
        .slice(0, limit)
        .map(this.withParties)
    );
  }

  countOpenForCustomer(shopId: string, customerId: string, startOfToday: Date): Promise<number> {
    return Promise.resolve(
      this.appointments.filter(
        (stored) =>
          stored.shopId === shopId &&
          stored.customerId === customerId &&
          (stored.status === 'requested' ||
            (stored.status === 'confirmed' &&
              stored.scheduledAt !== null &&
              stored.scheduledAt >= startOfToday))
      ).length
    );
  }

  findById(shopId: string, id: string): Promise<Appointment | null> {
    const found = this.find(shopId, id);
    return Promise.resolve(found ? this.withParties(found) : null);
  }

  create(shopId: string, input: NewAppointment): Promise<Appointment> {
    const now = this.now();
    const stored: StoredAppointment = {
      ...input,
      id: `appointment-${String(this.nextId++)}`,
      shopId,
      status: 'requested',
      scheduledAt: null,
      shopMessage: null,
      createdAt: now,
      updatedAt: now,
    };
    this.appointments.push(stored);
    return Promise.resolve(this.withParties(stored));
  }

  answer(
    shopId: string,
    id: string,
    from: readonly AppointmentStatus[],
    { status, scheduledAt, shopMessage }: AppointmentAnswer
  ): Promise<Appointment | null> {
    const found = this.find(shopId, id);
    if (!found || !from.includes(found.status)) {
      return Promise.resolve(null);
    }
    found.status = status;
    if (scheduledAt !== undefined) {
      found.scheduledAt = scheduledAt;
    }
    if (shopMessage !== undefined) {
      found.shopMessage = shopMessage;
    }
    found.updatedAt = this.now();
    return Promise.resolve(this.withParties(found));
  }

  private find(shopId: string, id: string) {
    return this.appointments.find((stored) => stored.shopId === shopId && stored.id === id);
  }

  private readonly withParties = (stored: StoredAppointment): Appointment => {
    const parties = this.findParties(stored.shopId, stored);
    if (!parties) {
      throw new Error('Test data: the appointment needs a customer and vehicle of the same shop');
    }
    return {
      id: stored.id,
      status: stored.status,
      ...parties,
      reason: stored.reason,
      preferredDate: stored.preferredDate,
      preferredSlot: stored.preferredSlot,
      scheduledAt: stored.scheduledAt,
      shopMessage: stored.shopMessage,
      createdAt: stored.createdAt,
      updatedAt: stored.updatedAt,
    };
  };
}

function matchesSearch({ customer, vehicle }: Appointment, search: string): boolean {
  const plate = normalizePlate(search);
  const digits = phoneSearchDigits(search);
  return (
    foldAccents(customer.name).includes(foldAccents(search)) ||
    (plate !== '' && (vehicle.plate?.includes(plate) ?? false)) ||
    (digits !== null && (customer.phone?.replace(/\D/g, '').includes(digits) ?? false))
  );
}
