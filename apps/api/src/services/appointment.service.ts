import { renderAppointmentCalendar } from '../domain/appointment-calendar.js';
import {
  bookingWindow,
  MAX_OPEN_APPOINTMENTS,
  openAppointmentStatuses,
  startOfDayIn,
  type Appointment,
  type AppointmentSlot,
  type AppointmentView,
} from '../domain/appointment.js';
import { calendarDateIn, type CalendarDate } from '../domain/maintenance.js';
import type { PortalContext } from '../domain/portal.js';
import type { ShopProfile } from '../domain/shop.js';
import {
  AppointmentClosedError,
  AppointmentDateOutOfRangeError,
  AppointmentLimitReachedError,
  AppointmentNotUpcomingError,
  AppointmentTimePassedError,
  NotFoundError,
} from '../errors.js';
import { blankToNull } from '../lib/text.js';
import type { AppointmentRepository } from '../repositories/appointments/index.js';
import type { ServiceTypeRepository } from '../repositories/service-types/index.js';
import type { ShopRepository } from '../repositories/shops/index.js';
import type { VehicleRepository } from '../repositories/vehicles/index.js';

import type { CustomerNotificationService } from './customer-notification.service.js';

/** A customer has far fewer appointments worth showing than this. */
const CUSTOMER_LIST_LIMIT = 20;

export interface AppointmentQuery {
  view: AppointmentView;
  search?: string | undefined;
  page: number;
  pageSize: number;
}

export interface AppointmentRequest {
  vehicleId: string;
  serviceTypeId: string | null;
  reason: string | null;
  preferredDate: CalendarDate;
  preferredSlot: AppointmentSlot;
}

/** The customer's appointments and which days they can ask for now. */
export interface CustomerAppointments {
  appointments: Appointment[];
  earliestDate: CalendarDate;
  latestDate: CalendarDate;
}

interface AppointmentDependencies {
  vehicles: Pick<VehicleRepository, 'findById'>;
  serviceTypes: Pick<ServiceTypeRepository, 'findById'>;
  shops: Pick<ShopRepository, 'findProfile'>;
  notifications: Pick<CustomerNotificationService, 'appointmentAnswered'>;
  /** Injected so tests can pin "now". */
  now?: (() => Date) | undefined;
}

/**
 * Visits customers ask for from the portal, and the shop's answer. The customer offers a day
 * and part of it; the shop confirms an exact time or declines, and the customer hears by email.
 */
export class AppointmentService {
  constructor(
    private readonly repository: AppointmentRepository,
    private readonly dependencies: AppointmentDependencies
  ) {}

  async list(shopId: string, { view, search, page, pageSize }: AppointmentQuery) {
    const { startOfToday } = await this.calendar(shopId);
    return this.repository.list(shopId, { view, startOfToday, search, page, pageSize });
  }

  /** Confirms a request, or moves a confirmed visit to another time. */
  async confirm(
    shopId: string,
    id: string,
    { scheduledAt, message }: { scheduledAt: Date; message: string | null }
  ): Promise<Appointment> {
    if (scheduledAt <= this.now()) {
      throw new AppointmentTimePassedError();
    }
    return this.answer(shopId, id, {
      status: 'confirmed',
      scheduledAt,
      shopMessage: blankToNull(message),
    });
  }

  /** Says no to a request, or calls off a visit already confirmed. */
  async decline(shopId: string, id: string, message: string | null): Promise<Appointment> {
    return this.answer(shopId, id, { status: 'declined', shopMessage: blankToNull(message) });
  }

  async listForCustomer({ shopId, customerId }: PortalContext): Promise<CustomerAppointments> {
    const [appointments, { today }] = await Promise.all([
      this.repository.listForCustomer(shopId, customerId, CUSTOMER_LIST_LIMIT),
      this.calendar(shopId),
    ]);
    return { appointments, ...bookingWindow(today) };
  }

  async request(
    { shopId, customerId }: PortalContext,
    input: AppointmentRequest
  ): Promise<Appointment> {
    const { vehicles, serviceTypes } = this.dependencies;
    const vehicle = await vehicles.findById(shopId, input.vehicleId);
    if (vehicle?.customerId !== customerId) {
      throw new NotFoundError('Vehicle', input.vehicleId);
    }
    if (input.serviceTypeId && !(await serviceTypes.findById(shopId, input.serviceTypeId))) {
      throw new NotFoundError('ServiceType', input.serviceTypeId);
    }
    const { today, startOfToday } = await this.calendar(shopId);
    const { earliestDate, latestDate } = bookingWindow(today);
    if (input.preferredDate < earliestDate || input.preferredDate > latestDate) {
      throw new AppointmentDateOutOfRangeError(earliestDate, latestDate);
    }
    const open = await this.repository.countOpenForCustomer(shopId, customerId, startOfToday);
    if (open >= MAX_OPEN_APPOINTMENTS) {
      throw new AppointmentLimitReachedError(MAX_OPEN_APPOINTMENTS);
    }
    return this.repository.create(shopId, {
      ...input,
      reason: blankToNull(input.reason),
      customerId,
    });
  }

  /** While it is still ahead: a confirmed visit whose time passed can no longer be cancelled. */
  async cancel(portal: PortalContext, id: string): Promise<Appointment> {
    const { shopId } = portal;
    const appointment = await this.findOwn(portal, id);
    if (appointment.scheduledAt && appointment.scheduledAt <= this.now()) {
      throw new AppointmentClosedError();
    }
    const cancelled = await this.repository.answer(shopId, id, openAppointmentStatuses, {
      status: 'cancelled',
    });
    if (!cancelled) {
      throw new AppointmentClosedError();
    }
    return cancelled;
  }

  /** The confirmed visit as a calendar file, with the time it has now. */
  async renderCalendar(portal: PortalContext, id: string): Promise<string> {
    const appointment = await this.findOwn(portal, id);
    const { status, scheduledAt } = appointment;
    const now = this.now();
    if (status !== 'confirmed' || !scheduledAt || scheduledAt <= now) {
      throw new AppointmentNotUpcomingError();
    }
    const shop = await this.findShop(portal.shopId);
    return renderAppointmentCalendar({ ...appointment, scheduledAt }, shop, now);
  }

  private async findOwn({ shopId, customerId }: PortalContext, id: string): Promise<Appointment> {
    const appointment = await this.repository.findById(shopId, id);
    if (appointment?.customer.id !== customerId) {
      throw new NotFoundError('Appointment', id);
    }
    return appointment;
  }

  private async answer(
    shopId: string,
    id: string,
    answer: Parameters<AppointmentRepository['answer']>[3]
  ): Promise<Appointment> {
    const answered = await this.repository.answer(shopId, id, openAppointmentStatuses, answer);
    if (!answered) {
      if (!(await this.repository.findById(shopId, id))) {
        throw new NotFoundError('Appointment', id);
      }
      throw new AppointmentClosedError();
    }
    // The answer stands even when the email cannot go out: the shop already gave it.
    await this.dependencies.notifications
      .appointmentAnswered(shopId, answered)
      .catch((error: unknown) => {
        console.error(`Could not email the customer about appointment ${id}:`, error);
      });
    return answered;
  }

  private async calendar(shopId: string): Promise<{ today: CalendarDate; startOfToday: Date }> {
    const { timezone } = await this.findShop(shopId);
    const today = calendarDateIn(this.now(), timezone);
    return { today, startOfToday: startOfDayIn(today, timezone) };
  }

  private async findShop(shopId: string): Promise<ShopProfile> {
    const shop = await this.dependencies.shops.findProfile(shopId);
    if (!shop) {
      throw new NotFoundError('Shop', shopId);
    }
    return shop;
  }

  private now(): Date {
    return this.dependencies.now?.() ?? new Date();
  }
}
