import { startOfDayIn } from '../domain/appointment.js';
import { orderAgeBuckets } from '../domain/dashboard.js';
import type {
  DashboardCustomer,
  DashboardStats,
  DashboardVehicle,
  DashboardSummary,
  OrderAgeBucket,
} from '../domain/dashboard.js';
import { addDays, calendarDateIn, daysBetween } from '../domain/maintenance.js';
import type { CalendarDate } from '../domain/maintenance.js';
import { PLAN_MODULES, type PlanModule } from '../domain/plan.js';
import { describeRepairJob } from '../domain/repair-job.js';
import type { RepairJob } from '../domain/repair-job.js';
import { NotFoundError } from '../errors.js';
import type { MembershipRole } from '../generated/prisma/client.js';
import type { DashboardRepository, OrderActivity } from '../repositories/dashboard/index.js';
import type { ShopRepository } from '../repositories/shops/shop.repository.js';

import type { MaintenanceDueService } from './maintenance-due.service.js';

const projectVehicle = ({ id, make, model, plate }: DashboardVehicle): DashboardVehicle => ({
  id,
  make,
  model,
  plate,
});
const projectCustomer = ({ id, name }: DashboardCustomer): DashboardCustomer => ({ id, name });

const WEEKS = 8;

/** The Monday of the week `date` falls in. */
function mondayOf(date: CalendarDate): CalendarDate {
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  return addDays(date, -((weekday + 6) % 7));
}

function hourIn(instant: Date, timezone: string): number {
  return Number(
    new Intl.DateTimeFormat('en-US', { timeZone: timezone, hourCycle: 'h23', hour: '2-digit' })
      .formatToParts(instant)
      .find((part) => part.type === 'hour')?.value ?? '0'
  );
}

function ageBucket(days: number): OrderAgeBucket {
  if (days <= 2) {
    return '0-2';
  }
  if (days <= 7) {
    return '3-7';
  }
  if (days <= 14) {
    return '8-14';
  }
  return '15+';
}

/** Pure: weeks and workload from the activity rows, in the shop's calendar. */
export function buildOrderStats(
  activity: OrderActivity[],
  today: CalendarDate,
  timezone: string,
  firstMonday: CalendarDate,
  withRevenue: boolean
): Pick<DashboardStats, 'weeks' | 'workload'> {
  const weeks = Array.from({ length: WEEKS }, (_, index) => ({
    weekStart: addDays(firstMonday, index * 7),
    opened: 0,
    delivered: 0,
    revenue: withRevenue ? 0 : null,
  }));
  const workload = orderAgeBuckets.map((bucket) => ({ bucket, inProgress: 0, waitingParts: 0 }));
  const weekOf = (instant: Date) =>
    weeks[Math.floor(daysBetween(firstMonday, calendarDateIn(instant, timezone)) / 7)];
  for (const order of activity) {
    const openedWeek = weekOf(order.openedAt);
    if (openedWeek) {
      openedWeek.opened++;
    }
    const deliveredWeek =
      order.status === 'delivered' && order.deliveredAt ? weekOf(order.deliveredAt) : undefined;
    if (deliveredWeek) {
      deliveredWeek.delivered++;
      if (deliveredWeek.revenue !== null) {
        deliveredWeek.revenue += order.total;
      }
    }
    if (order.status === 'in_progress' || order.status === 'waiting_parts') {
      const age = daysBetween(calendarDateIn(order.openedAt, timezone), today);
      const row = workload.find((entry) => entry.bucket === ageBucket(age));
      if (row) {
        row[order.status === 'in_progress' ? 'inProgress' : 'waitingParts']++;
      }
    }
  }
  return { weeks, workload };
}

export class DashboardService {
  constructor(
    private readonly repository: DashboardRepository,
    private readonly shops: ShopRepository,
    private readonly maintenance: Pick<MaintenanceDueService, 'list'>,
    private readonly now: () => Date = () => new Date()
  ) {}

  /**
   * The role decides which figures come back: money for the owner, none of the agenda for
   * the mechanic. The plan decides the rest: turnos, reminders and repairs only when it
   * includes them.
   */
  async getSummary(
    shopId: string,
    role: MembershipRole,
    modules: readonly PlanModule[] = PLAN_MODULES
  ): Promise<DashboardSummary> {
    const generatedAt = this.now();
    const shop = await this.shops.findProfile(shopId);
    if (!shop) {
      throw new NotFoundError('Shop', shopId);
    }
    const timezone = shop.timezone;
    const today = calendarDateIn(generatedAt, timezone);
    const start = startOfDayIn(today, timezone);
    const end = startOfDayIn(addDays(today, 1), timezone);
    const firstMonday = addDays(mondayOf(today), -(WEEKS - 1) * 7);
    const since = startOfDayIn(firstMonday, timezone);
    const isOwner = role === 'owner';
    const seesAgenda = role !== 'mechanic';
    const hasAppointments = modules.includes('portal');
    const hasMaintenance = modules.includes('maintenance');
    const hasRepairs = modules.includes('repairs');
    const noAppointments = Promise.resolve({ total: 0, data: [] });
    const [received, inProgress, waiting, finished, pending, agenda, activity, mix, visits, dues] =
      await Promise.all([
        this.repository.orders(shopId, 'received', 8, true),
        this.repository.orders(shopId, 'in_progress', 8, true),
        this.repository.orders(shopId, 'waiting_parts', 8, true),
        this.repository.orders(shopId, 'finished', 1),
        hasAppointments
          ? this.repository.appointments(shopId, 'pending', start, end, 8)
          : noAppointments,
        hasAppointments
          ? this.repository.appointments(shopId, 'upcoming', start, end, 8)
          : noAppointments,
        this.repository.orderActivity(shopId, since),
        isOwner ? this.repository.deliveredItemTotals(shopId, since) : null,
        seesAgenda && hasAppointments
          ? this.repository.confirmedVisits(
              shopId,
              start,
              startOfDayIn(addDays(today, 7), timezone)
            )
          : null,
        // ponytail: one page covers any real shop; paginate if a shop ever tracks thousands of reminders.
        seesAgenda && hasMaintenance
          ? this.maintenance.list(shopId, { view: 'all', page: 1, pageSize: 5000 })
          : null,
      ]);
    const stats: DashboardStats = {
      ...buildOrderStats(activity, today, timezone, firstMonday, isOwner),
      agenda:
        visits === null
          ? null
          : Array.from({ length: 7 }, (_, index) => {
              const date = addDays(today, index);
              const ofDay = visits.filter((visit) => calendarDateIn(visit, timezone) === date);
              const morning = ofDay.filter((visit) => hourIn(visit, timezone) < 12).length;
              return { date, morning, afternoon: ofDay.length - morning };
            }),
      maintenance:
        dues === null
          ? null
          : dues.data.reduce(
              (counts, due) => {
                if (!due.snoozed) {
                  counts[due.status]++;
                }
                return counts;
              },
              { overdue: 0, due: 0, upcoming: 0 }
            ),
      mix,
    };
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
    for await (const record of hasRepairs ? this.repository.openRepairs(shopId) : []) {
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
      stats,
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
