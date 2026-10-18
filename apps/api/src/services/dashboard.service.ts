import { startOfDayIn } from '../domain/appointment.js';
import type { DashboardCustomer, DashboardVehicle, DashboardSummary } from '../domain/dashboard.js';
import { addDays, calendarDateIn } from '../domain/maintenance.js';
import { describeRepairJob } from '../domain/repair-job.js';
import type { RepairJob } from '../domain/repair-job.js';
import { NotFoundError } from '../errors.js';
import type { DashboardRepository } from '../repositories/dashboard/index.js';
import type { ShopRepository } from '../repositories/shops/shop.repository.js';

const projectVehicle = ({ id, make, model, plate }: DashboardVehicle): DashboardVehicle => ({
  id,
  make,
  model,
  plate,
});
const projectCustomer = ({ id, name }: DashboardCustomer): DashboardCustomer => ({ id, name });

export class DashboardService {
  constructor(
    private readonly repository: DashboardRepository,
    private readonly shops: ShopRepository,
    private readonly now: () => Date = () => new Date()
  ) {}

  async getSummary(shopId: string): Promise<DashboardSummary> {
    const generatedAt = this.now();
    const shop = await this.shops.findProfile(shopId);
    if (!shop) {
      throw new NotFoundError('Shop', shopId);
    }
    const timezone = shop.timezone;
    const today = calendarDateIn(generatedAt, timezone);
    const start = startOfDayIn(today, timezone);
    const end = startOfDayIn(addDays(today, 1), timezone);
    const [received, inProgress, waiting, finished, pending, agenda] = await Promise.all([
      this.repository.orders(shopId, 'received', 8, true),
      this.repository.orders(shopId, 'in_progress', 8, true),
      this.repository.orders(shopId, 'waiting_parts', 8, true),
      this.repository.orders(shopId, 'finished', 1),
      this.repository.appointments(shopId, 'pending', start, end, 8),
      this.repository.appointments(shopId, 'upcoming', start, end, 8),
    ]);
    const overdue: RepairJob[] = [];
    const paused: RepairJob[] = [];
    const repairs: RepairJob[] = [];
    const keepBest = (
      items: RepairJob[],
      repair: RepairJob,
      compare: (a: RepairJob, b: RepairJob) => number,
      limit: number
    ) => {
      items.push(repair);
      items.sort(compare);
      if (items.length > limit) {
        items.pop();
      }
    };
    const byStart = (a: RepairJob, b: RepairJob) =>
      a.startedAt.getTime() - b.startedAt.getTime() || a.id.localeCompare(b.id);
    const byDeadline = (a: RepairJob, b: RepairJob) =>
      (a.estimatedEndDate ?? '').localeCompare(b.estimatedEndDate ?? '') ||
      a.id.localeCompare(b.id);
    for await (const record of this.repository.openRepairs(shopId)) {
      const repair = describeRepairJob(record);
      if (repair.status !== 'active' && repair.status !== 'on_hold') {
        continue;
      }
      keepBest(repairs, repair, byStart, 6);
      if (repair.estimatedEndDate !== null && repair.estimatedEndDate < today) {
        keepBest(overdue, repair, byDeadline, 8);
      }
      if (repair.status === 'on_hold') {
        keepBest(paused, repair, byStart, 8);
      }
    }
    type Attention = DashboardSummary['attention'][number];
    const attention: Attention[] = [];
    const seen = new Set<string>();
    const add = (item: Attention) => {
      const key = `${item.kind}:${item.id}`;
      if (attention.length < 8 && !seen.has(key)) {
        attention.push(item);
        seen.add(key);
      }
    };
    for (const repair of overdue) {
      add({
        id: repair.id,
        kind: 'repair',
        title: repair.title,
        description: repair.summary,
        vehicle: projectVehicle(repair.vehicle),
        customer: projectCustomer(repair.customer),
        reason: 'overdue_repair',
        openedAt: repair.startedAt.toISOString(),
        estimatedEndDate: repair.estimatedEndDate,
      });
    }
    for (const repair of paused) {
      add({
        id: repair.id,
        kind: 'repair',
        title: repair.title,
        description: repair.holdReason,
        vehicle: projectVehicle(repair.vehicle),
        customer: projectCustomer(repair.customer),
        reason: 'paused_repair',
        openedAt: repair.startedAt.toISOString(),
        estimatedEndDate: repair.estimatedEndDate,
      });
    }
    const orderCandidates = [...waiting.data].sort(
      (a, b) => a.openedAt.getTime() - b.openedAt.getTime() || a.id.localeCompare(b.id)
    );
    for (const order of orderCandidates) {
      add({
        id: order.id,
        kind: 'order',
        title: `#${String(order.number)}`,
        description: order.complaint,
        vehicle: projectVehicle(order.vehicle),
        customer: projectCustomer(order.customer),
        reason: 'waiting_parts',
        openedAt: order.openedAt.toISOString(),
        estimatedEndDate: null,
      });
    }
    for (const appointment of pending.data.sort(
      (a, b) => a.preferredDate.localeCompare(b.preferredDate) || a.id.localeCompare(b.id)
    )) {
      add({
        id: appointment.id,
        kind: 'appointment',
        title: appointment.reason ?? 'Appointment request',
        description: appointment.reason,
        vehicle: projectVehicle(appointment.vehicle),
        customer: projectCustomer(appointment.customer),
        reason: 'pending_request',
        openedAt: appointment.createdAt.toISOString(),
        estimatedEndDate: null,
      });
    }
    for (const order of [...received.data, ...inProgress.data, ...waiting.data].sort(
      (a, b) => a.openedAt.getTime() - b.openedAt.getTime() || a.id.localeCompare(b.id)
    )) {
      add({
        id: order.id,
        kind: 'order',
        title: `#${String(order.number)}`,
        description: order.complaint,
        vehicle: projectVehicle(order.vehicle),
        customer: projectCustomer(order.customer),
        reason: 'oldest_order',
        openedAt: order.openedAt.toISOString(),
        estimatedEndDate: null,
      });
    }
    return {
      generatedAt: generatedAt.toISOString(),
      today,
      timezone,
      counts: {
        openOrders: received.total + inProgress.total + waiting.total,
        inProgressOrders: inProgress.total,
        waitingPartsOrders: waiting.total,
        readyForDeliveryOrders: finished.total,
        todayAppointments: agenda.total,
        pendingRequests: pending.total,
      },
      attention,
      appointments: agenda.data.flatMap((appointment) =>
        appointment.scheduledAt === null
          ? []
          : [
              {
                id: appointment.id,
                scheduledAt: appointment.scheduledAt.toISOString(),
                vehicle: projectVehicle(appointment.vehicle),
                customer: projectCustomer(appointment.customer),
                reason: appointment.reason,
                serviceTypeName: appointment.serviceType?.name ?? null,
              },
            ]
      ),
      repairs: repairs.map((repair) => ({
        id: repair.id,
        number: repair.number,
        title: repair.title,
        status: repair.status as 'active' | 'on_hold',
        vehicle: projectVehicle(repair.vehicle),
        progress: repair.progress,
        currentStageTitle:
          repair.stages.find((stage) => stage.id === repair.currentStageId)?.title ?? null,
        estimatedEndDate: repair.estimatedEndDate,
        holdReason: repair.holdReason,
      })),
    };
  }
}
