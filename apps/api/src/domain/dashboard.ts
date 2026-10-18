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
export interface DashboardSummary {
  generatedAt: string;
  today: string;
  timezone: string;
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
