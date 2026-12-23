import type {
  Appointment,
  AppointmentAnswer,
  AppointmentStatus,
  AppointmentView,
  NewAppointment,
} from '../../domain/appointment.js';
import type { Page } from '../../domain/pagination.js';

export interface AppointmentListQuery {
  view: AppointmentView;
  /** When today starts in the shop: confirmed visits before it are past. */
  startOfToday: Date;
  /** Part of the customer's name or phone, or of the vehicle's plate. */
  search?: string | undefined;
  page: number;
  pageSize: number;
}

/** Every method takes the shop first: no query exists without it. */
export interface AppointmentRepository {
  /** pending by preferred day, upcoming by time, past newest first. */
  list(shopId: string, query: AppointmentListQuery): Promise<Page<Appointment>>;
  /** Newest first. */
  listForCustomer(shopId: string, customerId: string, limit: number): Promise<Appointment[]>;
  /** Requests still waiting, plus visits confirmed for `startOfToday` or later. */
  countOpenForCustomer(shopId: string, customerId: string, startOfToday: Date): Promise<number>;
  findById(shopId: string, id: string): Promise<Appointment | null>;
  create(shopId: string, input: NewAppointment): Promise<Appointment>;
  /**
   * Applies the answer only while the appointment is in one of `from`, so two people
   * answering at once cannot both win. null when it was not.
   */
  answer(
    shopId: string,
    id: string,
    from: readonly AppointmentStatus[],
    answer: AppointmentAnswer
  ): Promise<Appointment | null>;
}
