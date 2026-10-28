import { z } from 'zod';

import type { ToolDefinition } from '../assistant/index.js';
import {
  ORDER_STATUS_LABELS,
  Proposals,
  SeenRecords,
  wrapToolResult,
  type ProposedAction,
} from '../domain/assistant-chat.js';
import type { MembershipRole } from '../domain/auth.js';
import { isNoticeStatus } from '../domain/customer-notice.js';
import { renderVehicleHistory } from '../domain/intake-prompt.js';
import type { PlanModule } from '../domain/plan.js';
import { isLogOpen, MAX_LOG_NOTE_LENGTH } from '../domain/service-order-log-note.js';
import { allowedStatusChanges, type ServiceOrderStatus } from '../domain/service-order.js';
import { NotFoundError } from '../errors.js';

import type { AppointmentService } from './appointment.service.js';
import type { CustomerService } from './customer.service.js';
import type { DashboardService } from './dashboard.service.js';
import type { MaintenanceDueService } from './maintenance-due.service.js';
import type { ServiceOrderService } from './service-order.service.js';
import type { VehicleHistoryService } from './vehicle-history.service.js';
import type { VehicleService } from './vehicle.service.js';

/** Every tool answers with at most this many rows; `total` tells the model there are more. */
export const MAX_TOOL_ROWS = 15;
const MAX_TEXT = 400;
const SEARCH_ROWS = 5;
/** The longest message the appointment endpoints take for the customer. */
const MAX_APPOINTMENT_MESSAGE = 500;
const PENDING_PAGE_SIZE = 100;
const PENDING_MAX_PAGES = 10;
/** Roles by the least role that may run each action, as `requireRole` reads them. */
const FRONT_DESK = 'front_desk' satisfies MembershipRole;

export interface ChatToolServices {
  orders: Pick<ServiceOrderService, 'list' | 'get'>;
  customers: Pick<CustomerService, 'list' | 'get'>;
  vehicles: Pick<VehicleService, 'list' | 'get'>;
  history: Pick<VehicleHistoryService, 'timeline'>;
  appointments: Pick<AppointmentService, 'list'>;
  maintenance: Pick<MaintenanceDueService, 'list'>;
  dashboard: Pick<DashboardService, 'getSummary'>;
}

/** Who is asking, as the session says: tools never take any of this from the model. */
export interface ChatToolCaller {
  shopId: string;
  role: MembershipRole;
  modules: readonly PlanModule[];
}

const ORDER_STATUSES = [
  'received',
  'in_progress',
  'waiting_parts',
  'finished',
  'delivered',
  'cancelled',
] as const satisfies readonly ServiceOrderStatus[];

// Plain objects, not strict: a `shopId` or `role` the model adds is dropped, never read.
const Search = z.object({ search: z.string().trim().max(100) });
const ListOrders = z.object({
  status: z.enum(ORDER_STATUSES).optional(),
  search: z.string().trim().max(100).optional(),
  customerId: z.string().min(1).optional(),
  vehicleId: z.string().min(1).optional(),
});
const GetOrder = z.object({
  id: z.string().min(1).optional(),
  number: z.number().int().positive().optional(),
});
const ListCustomers = z.object({
  search: z.string().trim().max(100).optional(),
  kind: z.enum(['person', 'company']).optional(),
  inShop: z.boolean().optional(),
  noEmailNotices: z.boolean().optional(),
  noPortal: z.boolean().optional(),
  unreachable: z.boolean().optional(),
});
const VehicleHistory = z.object({ vehicleId: z.string().min(1) });
const Appointments = z.object({ view: z.enum(['pending', 'upcoming', 'past']) });
const Maintenance = z.object({ view: z.enum(['attention', 'upcoming']) });
const ProposeStatus = z.object({ orderId: z.string().min(1), status: z.enum(ORDER_STATUSES) });
const ProposeNote = z.object({ orderId: z.string().min(1), text: z.string() });
const ProposeConfirmation = z.object({
  appointmentId: z.string().min(1),
  scheduledAt: z.string().datetime({ offset: true }),
  message: z.string().max(MAX_APPOINTMENT_MESSAGE).optional(),
});
const ProposeDecline = z.object({
  appointmentId: z.string().min(1),
  message: z.string().max(MAX_APPOINTMENT_MESSAGE).optional(),
});

/**
 * A tool's input in the strict shape Claude and OpenAI require: a closed object that lists every
 * property as required, with the optional ones nullable (null reads as "not given", see run).
 */
const obj = (properties: Record<string, Record<string, unknown>>, required: string[] = []) => ({
  type: 'object' as const,
  properties: Object.fromEntries(
    Object.entries(properties).map(([key, schema]) => [
      key,
      required.includes(key) ? schema : nullable(schema),
    ])
  ),
  required: Object.keys(properties),
  additionalProperties: false,
});

/** anyOf with null, the one nullable form both providers take (Claude refuses an enum next to a type list). */
function nullable(schema: Record<string, unknown>): Record<string, unknown> {
  const { description, ...rest } = schema;
  return {
    ...(description === undefined ? {} : { description }),
    anyOf: [rest, { type: 'null' }],
  };
}

/** A tool's raw input as the model sent it, before the tool's own zod check. */
type ToolInput = Record<string, unknown>;

/** Strict tools send null for an optional field the model leaves out; the checks read it as absent. */
function withoutNulls(input: unknown): ToolInput {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    return {};
  }
  return Object.fromEntries(Object.entries(input).filter(([, value]) => value !== null));
}
const text = (description: string) => ({ type: 'string', description });

const clip = (value: string | null): string | null =>
  value === null || value.length <= MAX_TEXT ? value : `${value.slice(0, MAX_TEXT)}…`;
const proposalReady = {
  status: 'proposal_ready',
  note: 'Propuesta lista: la persona la confirma con un clic. Todavía no se cambió nada.',
};
const day = (date: Date | null): string | null => (date ? date.toISOString().slice(0, 10) : null);

/** What the proposals need to word a card: the shop's own clock. */
export interface ChatToolOptions {
  now?: (() => Date) | undefined;
  timezone?: string | undefined;
}

/**
 * The tools of one chat turn, built for one caller: every lookup goes through a service with the
 * caller's shop, so the model can only see that shop. `seen` collects the ids handed over, for
 * the links of the answer. Appointments and reminders exist only when the plan has their module,
 * and money is the owner's, as on the dashboard.
 *
 * Nothing here writes. The `propose_*` tools only look (the services they hold have no write
 * method) and register a proposal in `proposals`; the person confirms it on a card, and the web
 * runs it through the usual endpoints with their own session.
 */
export function createChatTools(
  services: ChatToolServices,
  caller: ChatToolCaller,
  { now = () => new Date(), timezone = 'UTC' }: ChatToolOptions = {}
) {
  const { shopId, role, modules } = caller;
  const seen = new SeenRecords();
  const proposals = new Proposals();

  const order = (row: {
    id: string;
    number: number;
    status: string;
    vehicle: { id: string; make: string; model: string; plate: string | null };
    customer: { id: string; name: string };
    complaint: string | null;
    openedAt: Date;
  }) => {
    seen.add('order', row.id);
    seen.add('vehicle', row.vehicle.id);
    seen.add('customer', row.customer.id);
    return {
      id: row.id,
      number: row.number,
      status: row.status,
      vehicle: {
        id: row.vehicle.id,
        name: `${row.vehicle.make} ${row.vehicle.model}`,
        plate: row.vehicle.plate,
      },
      customer: { id: row.customer.id, name: row.customer.name },
      complaint: clip(row.complaint),
      openedAt: day(row.openedAt),
    };
  };
  const vehicle = (row: Awaited<ReturnType<ChatToolServices['vehicles']['get']>>) => {
    seen.add('vehicle', row.id);
    seen.add('customer', row.customerId);
    return {
      id: row.id,
      name: `${row.make} ${row.model}`,
      year: row.year,
      plate: row.plate,
      owner: { id: row.customer.id, name: row.customer.name },
      odometer: row.currentOdometer,
      unit: row.usageUnit,
      openOrder: row.activity.openOrder,
      lastVisit: day(row.activity.lastVisitAt),
    };
  };
  const customer = (
    row: Awaited<ReturnType<ChatToolServices['customers']['list']>>['data'][number]
  ) => {
    seen.add('customer', row.id);
    return {
      id: row.id,
      name: row.name,
      kind: row.kind,
      phone: row.phone,
      email: row.email,
      vehicles: row.vehicleCount,
      ordersInShop: row.activity.ordersInShop,
      lastVisit: day(row.activity.lastVisitAt),
      usedPortal: row.activity.hasUsedPortal,
    };
  };
  const party = (
    vehicleRow: { id: string; make: string; model: string; plate: string | null },
    customerRow: { id: string; name: string }
  ) => {
    seen.add('vehicle', vehicleRow.id);
    seen.add('customer', customerRow.id);
    return {
      vehicle: {
        id: vehicleRow.id,
        name: `${vehicleRow.make} ${vehicleRow.model}`,
        plate: vehicleRow.plate,
      },
      customer: { id: customerRow.id, name: customerRow.name },
    };
  };
  const page = { page: 1, pageSize: MAX_TOOL_ROWS };

  /** Registers a proposal and tells the model it is ready, or that the turn is full. */
  function propose(proposal: ProposedAction) {
    if (!proposals.add(proposal)) {
      return { error: 'Too many proposals in one answer. Tell the person what is left to do.' };
    }
    return proposalReady;
  }

  async function proposedOrder(id: string) {
    try {
      const found = await services.orders.get(shopId, id);
      seen.add('order', found.id);
      return found;
    } catch (error) {
      return notFound(error, 'No order matches that in this shop.');
    }
  }

  /** The pending requests are the only ones the shop can still answer (and the portal's module is on). */
  async function pendingAppointment(id: string) {
    for (let pageNumber = 1; pageNumber <= PENDING_MAX_PAGES; pageNumber++) {
      const result = await services.appointments.list(shopId, {
        view: 'pending',
        page: pageNumber,
        pageSize: PENDING_PAGE_SIZE,
      });
      const found = result.data.find((appointment) => appointment.id === id);
      if (found) {
        return found;
      }
      if (pageNumber * PENDING_PAGE_SIZE >= result.total) {
        break;
      }
    }
    return { error: 'No pending appointment request matches that in this shop.' };
  }

  /** The email rules of CustomerNotificationService that can be known from here. */
  async function statusEmailNote(
    found: { notifyCustomer: boolean; customer: { id: string } },
    status: ServiceOrderStatus
  ): Promise<string | null> {
    if (!found.notifyCustomer || !isNoticeStatus(status) || !modules.includes('portal')) {
      return null;
    }
    try {
      const customerRow = await services.customers.get(shopId, found.customer.id);
      if (!customerRow.email || !customerRow.notifyOptIn) {
        return null;
      }
    } catch (error) {
      if (error instanceof NotFoundError) {
        return null;
      }
      throw error;
    }
    // The shop's own choice of which statuses send an email is not visible from here.
    return 'Se le avisa por mail al cliente si el taller tiene activo el aviso de ese estado.';
  }

  const orderLabel = (found: { number: number }) => `la orden #${String(found.number)}`;

  const handlers: Record<string, (input: unknown) => Promise<unknown>> = {
    async search_shop(input) {
      const { search } = Search.parse(input);
      const query = { page: 1, pageSize: SEARCH_ROWS, search };
      const [orders, vehicles, customers] = await Promise.all([
        services.orders.list(shopId, query),
        services.vehicles.list(shopId, query),
        services.customers.list(shopId, query),
      ]);
      return {
        orders: orders.data.map(order),
        vehicles: vehicles.data.map(vehicle),
        customers: customers.data.map(customer),
        totals: { orders: orders.total, vehicles: vehicles.total, customers: customers.total },
      };
    },
    async list_orders(input) {
      const query = ListOrders.parse(input);
      const result = await services.orders.list(shopId, { ...page, ...query });
      return { total: result.total, orders: result.data.map(order) };
    },
    async get_order(input) {
      const { id, number } = GetOrder.parse(input);
      if (id === undefined && number === undefined) {
        return { error: 'Give the order id or its number.' };
      }
      try {
        const found =
          id === undefined
            ? await findByNumber(number ?? 0)
            : await services.orders.get(shopId, id);
        return {
          order: {
            ...order(found),
            diagnosis: clip(found.diagnosis),
            notes: clip(found.notes),
            odometerIn: found.odometerIn,
            finishedAt: day(found.finishedAt),
            deliveredAt: day(found.deliveredAt),
            // As the order page shows it to everyone who can open orders.
            total: found.total,
            items: found.items.slice(0, MAX_TOOL_ROWS).map((item) => ({
              kind: item.kind,
              description: clip(item.description),
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              lineTotal: item.lineTotal,
            })),
          },
        };
      } catch (error) {
        return notFound(error, 'No order matches that in this shop.');
      }
    },
    async list_customers(input) {
      const query = ListCustomers.parse(input);
      const flag = (value: boolean | undefined) => (value ? (true as const) : undefined);
      const result = await services.customers.list(shopId, {
        ...page,
        search: query.search,
        kind: query.kind,
        inShop: flag(query.inShop),
        noEmailNotices: flag(query.noEmailNotices),
        noPortal: flag(query.noPortal),
        unreachable: flag(query.unreachable),
      });
      return { total: result.total, customers: result.data.map(customer) };
    },
    async get_vehicle_history(input) {
      const { vehicleId } = VehicleHistory.parse(input);
      try {
        const found = await services.vehicles.get(shopId, vehicleId);
        const timeline = await services.history.timeline(shopId, vehicleId, modules);
        return {
          vehicle: vehicle(found),
          history: renderVehicleHistory(found, timeline),
          orders: timeline.orders.slice(0, MAX_TOOL_ROWS).map((visit) => {
            seen.add('order', visit.id);
            return {
              id: visit.id,
              number: visit.number,
              status: visit.status,
              openedAt: day(visit.openedAt),
            };
          }),
        };
      } catch (error) {
        return notFound(error, 'No vehicle matches that in this shop.');
      }
    },
    async list_appointments(input) {
      const { view } = Appointments.parse(input);
      const result = await services.appointments.list(shopId, { view, ...page });
      return {
        total: result.total,
        appointments: result.data.map((appointment) => ({
          id: appointment.id,
          status: appointment.status,
          ...party(appointment.vehicle, appointment.customer),
          service: appointment.serviceType?.name ?? null,
          reason: clip(appointment.reason),
          preferredDate: appointment.preferredDate,
          preferredSlot: appointment.preferredSlot,
          scheduledAt: appointment.scheduledAt?.toISOString() ?? null,
        })),
      };
    },
    async list_maintenance_due(input) {
      const { view } = Maintenance.parse(input);
      const result = await services.maintenance.list(shopId, { view, ...page });
      return {
        total: result.total,
        reminders: result.data.map((due) => ({
          ...party(due.vehicle, due.customer),
          service: due.serviceType.name,
          status: due.status,
          dueDate: due.dueDate,
          dueOdometer: due.dueOdometer,
          daysLeft: due.daysLeft,
          distanceLeft: due.distanceLeft,
          phone: due.customer.phone,
        })),
      };
    },
    async propose_order_status(input) {
      const parsed = ProposeStatus.safeParse(input);
      if (!parsed.success) {
        return { error: 'Give the order id and one of the order statuses.' };
      }
      const { orderId, status } = parsed.data;
      const found = await proposedOrder(orderId);
      if ('error' in found) {
        return found;
      }
      const allowed = allowedStatusChanges[found.status];
      if (!allowed.includes(status)) {
        return {
          error: `Order #${String(found.number)} is ${found.status} and cannot go to ${status}. From ${found.status} it can go to: ${allowed.join(', ') || 'nowhere, it is final'}.`,
        };
      }
      return propose({
        kind: 'order_status',
        summary: `Pasar ${orderLabel(found)} a ${ORDER_STATUS_LABELS[status]}`,
        detail: await statusEmailNote(found, status),
        target: { orderId: found.id, orderNumber: found.number },
        payload: { status },
      });
    },
    async propose_log_note(input) {
      const parsed = ProposeNote.safeParse(input);
      if (!parsed.success) {
        return { error: 'Give the order id and the text of the note.' };
      }
      const text = parsed.data.text.trim();
      if (!text) {
        return { error: 'The note is empty.' };
      }
      if (text.length > MAX_LOG_NOTE_LENGTH) {
        return {
          error: `The note is too long: ${String(MAX_LOG_NOTE_LENGTH)} characters at most.`,
        };
      }
      const found = await proposedOrder(parsed.data.orderId);
      if ('error' in found) {
        return found;
      }
      if (!isLogOpen(found.status)) {
        return { error: 'The order is closed (delivered or cancelled): its log is read only.' };
      }
      return propose({
        kind: 'log_note',
        summary: `Anotar en la bitácora de ${orderLabel(found)}`,
        detail: 'Queda firmada con tu nombre.',
        target: { orderId: found.id, orderNumber: found.number },
        payload: { text },
      });
    },
    async propose_appointment_confirmation(input) {
      const parsed = ProposeConfirmation.safeParse(input);
      if (!parsed.success) {
        return {
          error: `Give the appointment id, the exact time as ISO 8601 with its UTC offset (like 2026-11-03T10:00:00-03:00) and optionally a message of at most ${String(MAX_APPOINTMENT_MESSAGE)} characters.`,
        };
      }
      const { appointmentId, scheduledAt, message } = parsed.data;
      const when = new Date(scheduledAt);
      if (when <= now()) {
        return { error: 'That time already passed: give a time from now on.' };
      }
      const found = await pendingAppointment(appointmentId);
      if ('error' in found) {
        return found;
      }
      party(found.vehicle, found.customer);
      return propose({
        kind: 'appointment_confirmation',
        summary: `Confirmar el turno de ${found.customer.name} (${describeVehicle(found.vehicle)}) para el ${formatDay(when, timezone)} a las ${formatTime(when, timezone)}`,
        detail: emailNote(found),
        target: { appointmentId: found.id },
        payload: { scheduledAt: when.toISOString(), message: blankToNull(message) },
      });
    },
    async propose_appointment_decline(input) {
      const parsed = ProposeDecline.safeParse(input);
      if (!parsed.success) {
        return {
          error: `Give the appointment id and optionally a message of at most ${String(MAX_APPOINTMENT_MESSAGE)} characters.`,
        };
      }
      const { appointmentId, message } = parsed.data;
      const found = await pendingAppointment(appointmentId);
      if ('error' in found) {
        return found;
      }
      party(found.vehicle, found.customer);
      return propose({
        kind: 'appointment_decline',
        summary: `Rechazar el turno de ${found.customer.name} (${describeVehicle(found.vehicle)})`,
        detail: emailNote(found),
        target: { appointmentId: found.id },
        payload: { message: blankToNull(message) },
      });
    },
    async shop_figures() {
      const summary = await services.dashboard.getSummary(shopId, role, modules);
      const isOwner = role === 'owner';
      return {
        today: summary.today,
        timezone: summary.timezone,
        counts: summary.counts,
        // The dashboard's rule again: weekly revenue and the labor/parts mix are the owner's.
        weeks: summary.stats.weeks.map((week) => ({
          weekStart: week.weekStart,
          opened: week.opened,
          delivered: week.delivered,
          revenue: isOwner ? week.revenue : null,
        })),
        mix: isOwner ? summary.stats.mix : null,
        workload: summary.stats.workload,
        maintenance: summary.stats.maintenance,
        needsAttention: summary.attention.map((item) => {
          seen.add(
            item.kind === 'order' ? 'order' : 'vehicle',
            item.kind === 'order' ? item.id : item.vehicle.id
          );
          return {
            id: item.id,
            kind: item.kind,
            title: clip(item.title),
            reason: item.reason,
            ...party(item.vehicle, item.customer),
          };
        }),
      };
    },
  };

  async function findByNumber(number: number) {
    const { data } = await services.orders.list(shopId, { ...page, search: `#${String(number)}` });
    const match = data.find((row) => row.number === number);
    if (!match) {
      throw new NotFoundError('ServiceOrder', String(number));
    }
    return services.orders.get(shopId, match.id);
  }

  const definitions: ToolDefinition[] = [
    {
      name: 'search_shop',
      description:
        'Search orders, vehicles and customers at once by text: a name, a plate, a make, an order number.',
      input_schema: obj({ search: text('Words to look for') }, ['search']),
    },
    {
      name: 'list_orders',
      description:
        'List service orders, newest first, optionally by status, text, customer or vehicle.',
      input_schema: obj({
        status: { type: 'string', enum: [...ORDER_STATUSES] },
        search: text('Text, a plate or an order number'),
        customerId: text('A customer id returned by another tool'),
        vehicleId: text('A vehicle id returned by another tool'),
      }),
    },
    {
      name: 'get_order',
      description:
        'One order in full: status, complaint, diagnosis, items and total. By id or by number.',
      input_schema: obj({
        id: text('The order id'),
        number: { type: 'integer', description: 'The order number' },
      }),
    },
    {
      name: 'list_customers',
      description:
        'List customers by text and quick filters: in the shop now, no email notices, never opened the portal, unreachable.',
      input_schema: obj({
        search: text('A name, phone or document'),
        kind: { type: 'string', enum: ['person', 'company'] },
        inShop: { type: 'boolean' },
        noEmailNotices: { type: 'boolean' },
        noPortal: { type: 'boolean' },
        unreachable: { type: 'boolean' },
      }),
    },
    {
      name: 'get_vehicle_history',
      description:
        "A vehicle's service history: recent orders, what was done and what is coming up.",
      input_schema: obj({ vehicleId: text('A vehicle id returned by another tool') }, [
        'vehicleId',
      ]),
    },
    {
      name: 'shop_figures',
      description:
        "The shop's numbers: open orders by state, weeks opened and delivered, workload, what needs attention. Revenue only for the owner.",
      input_schema: obj({}),
    },
  ];
  if (modules.includes('portal')) {
    definitions.push({
      name: 'list_appointments',
      description: 'Appointments customers asked for: pending to answer, upcoming or past.',
      input_schema: obj({ view: { type: 'string', enum: ['pending', 'upcoming', 'past'] } }, [
        'view',
      ]),
    });
  }
  if (modules.includes('maintenance')) {
    definitions.push({
      name: 'list_maintenance_due',
      description: 'Maintenance reminders: the ones that need attention now, or the upcoming ones.',
      input_schema: obj({ view: { type: 'string', enum: ['attention', 'upcoming'] } }, ['view']),
    });
  }

  // What a person may propose is what their role may run, as `requireRole` reads the endpoints:
  // any staff changes a status; front desk writes the log and answers appointments (owner passes).
  const mayRun = (least: MembershipRole) => role === 'owner' || role === least;
  const statusEnum = { type: 'string', enum: [...ORDER_STATUSES] };
  definitions.push({
    name: 'propose_order_status',
    description:
      'Propose moving an order to another status. Only checks it is allowed and shows the person a card to confirm; nothing changes until they click. Use ids exactly as a lookup returned them.',
    input_schema: obj({ orderId: text('The order id'), status: statusEnum }, ['orderId', 'status']),
  });
  if (mayRun(FRONT_DESK)) {
    definitions.push({
      name: 'propose_log_note',
      description:
        "Propose adding a note to an order's log, signed by the person. Only shows a card to confirm; nothing is written until they click.",
      input_schema: obj(
        {
          orderId: text('The order id'),
          text: text(`The note, at most ${String(MAX_LOG_NOTE_LENGTH)} characters`),
        },
        ['orderId', 'text']
      ),
    });
  }
  if (modules.includes('portal') && mayRun(FRONT_DESK)) {
    definitions.push(
      {
        name: 'propose_appointment_confirmation',
        description:
          'Propose confirming a pending appointment request at an exact time; the customer is told by email. Only shows a card to confirm; nothing is answered until the person clicks.',
        input_schema: obj(
          {
            appointmentId: text('The appointment id'),
            scheduledAt: text(
              'The exact time as ISO 8601 with the shop UTC offset, like 2026-11-03T10:00:00-03:00'
            ),
            message: text(
              `A message for the customer, at most ${String(MAX_APPOINTMENT_MESSAGE)} characters`
            ),
          },
          ['appointmentId', 'scheduledAt']
        ),
      },
      {
        name: 'propose_appointment_decline',
        description:
          'Propose declining a pending appointment request; the customer is told by email. Only shows a card to confirm; nothing is answered until the person clicks.',
        input_schema: obj(
          {
            appointmentId: text('The appointment id'),
            message: text(
              `A message for the customer, at most ${String(MAX_APPOINTMENT_MESSAGE)} characters`
            ),
          },
          ['appointmentId']
        ),
      }
    );
  }

  /** Runs one tool for the model; a tool this plan does not offer is as unknown as a made-up one. */
  async function run(name: string, input: unknown): Promise<string> {
    const handler = definitions.some((tool) => tool.name === name) ? handlers[name] : undefined;
    if (!handler) {
      throw new Error(`Unknown tool: ${name}`);
    }
    return wrapToolResult(name, await handler(withoutNulls(input ?? {})));
  }

  return { definitions, run, seen, proposals };
}

const blankToNull = (value: string | undefined): string | null => {
  const trimmed = value?.trim();
  return trimmed === undefined || trimmed === '' ? null : trimmed;
};

const describeVehicle = (row: { make: string; model: string; plate: string | null }) =>
  [row.make, row.model, row.plate].filter(Boolean).join(' ');

/** Appointment answers always email a customer who left an address (CustomerNotificationService). */
const emailNote = (row: { customer: { email: string | null } }): string =>
  row.customer.email
    ? 'Se le avisa por mail al cliente.'
    : 'El cliente no tiene mail: avisale por otro medio.';

const formatDay = (instant: Date, timezone: string): string =>
  new Intl.DateTimeFormat('es-AR', {
    timeZone: timezone,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(instant);

const formatTime = (instant: Date, timezone: string): string =>
  new Intl.DateTimeFormat('es-AR', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(instant);

function notFound(error: unknown, message: string): { error: string } {
  if (error instanceof NotFoundError) {
    return { error: message };
  }
  throw error;
}
