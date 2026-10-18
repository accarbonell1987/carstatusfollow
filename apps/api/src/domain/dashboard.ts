import type { Appointment } from './appointment.js';
import type { RepairProgress } from './repair-job.js';

export interface DashboardVehicle {
  id: string;
  make: string;
  model: string;
  plate: string | null;
}
export interface DashboardCustomer {
  id: string;
  name: string;
}
/** How long an open order has been in the shop, in calendar days. */
export type OrderAgeBucket = '0-2' | '3-7' | '8-14' | '15+';
export const orderAgeBuckets: readonly OrderAgeBucket[] = ['0-2', '3-7', '8-14', '15+'];

/**
 * Figures for the charts. Each block is `null` when the signed-in role may not see it:
 * money is the owner's, the agenda and maintenance are front desk's and the owner's,
 * the workload is everyone's.
 */
export interface DashboardStats {
  /** Last eight weeks, oldest first; `weekStart` is a Monday in the shop's calendar. */
  weeks: { weekStart: string; opened: number; delivered: number; revenue: number | null }[];
  /** Open orders by age, for the mechanic's queue. */
  workload: { bucket: OrderAgeBucket; inProgress: number; waitingParts: number }[];
  /** Confirmed visits for the next seven days, today first, by half of the day. */
  agenda: { date: string; morning: number; afternoon: number }[] | null;
  maintenance: { overdue: number; due: number; upcoming: number } | null;
  /** Labor against parts in the orders delivered over the same eight weeks. */
  mix: { labor: number; parts: number } | null;
}

export interface DashboardSummary {
  generatedAt: string;
  today: string;
  timezone: string;
  stats: DashboardStats;
  counts: {
    openOrders: number;
    inProgressOrders: number;
    waitingPartsOrders: number;
    readyForDeliveryOrders: number;
    todayAppointments: number;
    pendingRequests: number;
  };
  attention: {
    id: string;
    kind: 'repair' | 'order' | 'appointment';
    title: string;
    description: string | null;
    vehicle: DashboardVehicle;
    customer: DashboardCustomer;
    reason:
      'overdue_repair' | 'paused_repair' | 'waiting_parts' | 'pending_request' | 'oldest_order';
    openedAt: string | null;
    estimatedEndDate: string | null;
  }[];
  appointments: {
    id: string;
    scheduledAt: string;
    vehicle: DashboardVehicle;
    customer: DashboardCustomer;
    reason: string | null;
    serviceTypeName: string | null;
  }[];
  repairs: {
    id: string;
    number: number;
    title: string;
    status: 'active' | 'on_hold';
    vehicle: DashboardVehicle;
    progress: RepairProgress;
    currentStageTitle: string | null;
    estimatedEndDate: string | null;
    holdReason: string | null;
  }[];
}

export type DashboardAppointment = Appointment;
