/** Read-only operational summary returned by GET /api/dashboard. */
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

export type OrderAgeBucket = '0-2' | '3-7' | '8-14' | '15+';

/** Chart figures. A block is `null` when the signed-in role may not see it. */
export interface DashboardStats {
  weeks: { weekStart: string; opened: number; delivered: number; revenue: number | null }[];
  workload: { bucket: OrderAgeBucket; inProgress: number; waitingParts: number }[];
  agenda: { date: string; morning: number; afternoon: number }[] | null;
  maintenance: { overdue: number; due: number; upcoming: number } | null;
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
    progress: { done: number; total: number; percent: number };
    currentStageTitle: string | null;
    estimatedEndDate: string | null;
    holdReason: string | null;
  }[];
}
