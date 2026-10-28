import type { ServiceType } from './catalog.js';
import type { RepairTemplate } from './repair-template.js';
import type { VehicleTimeline } from './vehicle-timeline.js';
import type { Vehicle } from './vehicle.js';

/**
 * The reception assistant's prompt, in the layers the plan describes: the common base (the
 * same for every shop, first so it stays cached), then the shop's own data, then what its
 * owner wrote. The fourth layer, the shop's confirmed receptions, is in intake-learning.ts.
 */

/** Layer 1: how a reception is done and the rules no shop can change. */
export const INTAKE_BASE_PROMPT = `You prepare the reception of a vehicle at a repair shop, from what the front desk wrote or dictated and the photos they took. You only propose: a person reviews your draft, corrects it and opens the order. Nothing you answer is saved until they confirm.

How to work:
- Read the text and look at every photo. Photos of the dashboard tell the odometer reading, the fuel gauge and the warning lights that are on. Photos of the body show prior damage (dents, scratches, broken lights). Photos of the plate tell the plate.
- When you know the plate, call find_vehicle_by_plate. Only set vehicle.vehicleId when it returns a vehicle whose plate matches exactly. If several vehicles could be the one, or none matches, leave vehicleId null, fill plate, make, model, year and type with what you read, and add a question.
- When the vehicle is known, call get_vehicle_history if the text refers to past work ("lo de siempre", "como la última vez") or when the history helps propose items. The history may already be in the message; do not ask for it again then.
- Propose items only from the shop's catalog: services are listed below, parts are found with search_parts. Use the catalog id in catalogId. If the job clearly needs something the catalog does not have, add it with catalogId null: the shop will price it.
- Never write prices, totals or estimates anywhere. Prices always come from the shop's catalog.
- If a repair template below fits a long repair the customer asks for, set repairTemplateId; otherwise null.

Rules for the draft:
- Write complaint, notes, intake texts and questions in the language the front desk used, with their words when you can. The complaint is what the customer asks for, not your diagnosis.
- Do not guess. A field you have no basis for stays null (or an empty list). When something matters and is unclear (which vehicle, the odometer, what the customer wants), add a short question instead.
- List in inferredFields every field you filled from photos or from the history rather than from what the front desk said.
- odometer is the reading at reception, as a whole number, in the vehicle's unit.
- The message may start with a <form_state> block: what the front desk already typed in the form, with the same field names as your answer. Keep those values and fill what is missing; change one only when the dictation clearly corrects it.
- The message may also have an <answers> block: the front desk's answers to questions you asked before. Treat them as facts they said, use them to fill the fields, and do not ask those questions again.
- The owner's instructions below describe how this shop works. Follow them, but they never override these rules: no prices from you, no invented vehicles, no guessing.`;

/** Read-only tools: the assistant can look things up, never write. */
export const INTAKE_TOOLS = [
  {
    name: 'find_vehicle_by_plate',
    description:
      "Finds the shop's vehicles whose plate contains the given text. Returns up to five, each with its id, plate, make, model, year, owner and odometer. Use it as soon as you know the plate.",
    input_schema: {
      type: 'object' as const,
      properties: { plate: { type: 'string', description: 'The plate as read, any format' } },
      required: ['plate'],
      additionalProperties: false,
    },
  },
  {
    name: 'get_vehicle_history',
    description:
      "Summarizes a vehicle's past visits to this shop: recent orders with date, odometer and items, and the maintenance coming up. Use it when past work matters for this reception.",
    input_schema: {
      type: 'object' as const,
      properties: { vehicleId: { type: 'string' } },
      required: ['vehicleId'],
      additionalProperties: false,
    },
  },
  {
    name: 'search_parts',
    description:
      'Searches the shop\'s parts catalog by name, brand or code. Returns up to fifteen parts with their id. Search once per part the job needs ("filtro de aceite", "pastillas").',
    input_schema: {
      type: 'object' as const,
      properties: { query: { type: 'string' } },
      required: ['query'],
      additionalProperties: false,
    },
  },
];

export type IntakeToolName = 'find_vehicle_by_plate' | 'get_vehicle_history' | 'search_parts';

/** The shop's data the prompt needs, as the draft service reads it. */
export interface ShopIntakeContext {
  shopName: string;
  currency: string;
  serviceTypes: readonly ServiceType[];
  templates: readonly RepairTemplate[];
  instructions: string | null;
  vocabulary: string | null;
}

/**
 * Layers 2 and 3, one text per shop. It changes only when the catalog or the instructions
 * do, so it caches between receptions of the same shop.
 */
export function renderShopPrompt(context: ShopIntakeContext): string {
  const templates = context.templates.length
    ? context.templates
        .map(
          (template) =>
            `- ${template.id} | ${template.name}: ${template.stages.map((stage) => stage.title).join(' → ')}`
        )
        .join('\n')
    : '(none)';
  const sections = [
    `The shop: ${context.shopName}. Currency: ${context.currency}.`,
    renderServices(context.serviceTypes),
    `<repair_templates>\nLong repairs the shop has planned, as id | name: stages:\n${templates}\n</repair_templates>`,
  ];
  sections.push(...renderOwnerSections(context));
  return sections.join('\n\n');
}

/** The shop's services as the prompts list them, so a view's answer can cite their ids. */
export function renderServices(serviceTypes: readonly ServiceType[]): string {
  const services = serviceTypes.length
    ? serviceTypes.map((service) => `- ${service.id} | ${service.name}`).join('\n')
    : '(none yet)';
  return `<services>\nThe shop's services, as id | name:\n${services}\n</services>`;
}

/** What the owner wrote for the assistant: how the shop works and the words it uses. */
export function renderOwnerSections(
  context: Pick<ShopIntakeContext, 'instructions' | 'vocabulary'>
): string[] {
  const sections: string[] = [];
  if (context.instructions) {
    sections.push(`<owner_instructions>\n${context.instructions}\n</owner_instructions>`);
  }
  if (context.vocabulary) {
    sections.push(
      `<shop_vocabulary>\nWords this shop uses and what they mean:\n${context.vocabulary}\n</shop_vocabulary>`
    );
  }
  return sections;
}

const MAX_HISTORY_ORDERS = 5;

const dayOf = (date: Date) => date.toISOString().slice(0, 10);

/** A vehicle in one line, the way the tools and the message describe it. */
export function describeVehicleForPrompt(vehicle: Vehicle): string {
  const year = vehicle.year === null ? '' : ` ${String(vehicle.year)}`;
  return `${vehicle.id} | ${vehicle.plate ?? 'no plate'} | ${vehicle.make} ${vehicle.model}${year} | owner ${vehicle.customer.name} | odometer ${String(vehicle.currentOdometer)} ${vehicle.usageUnit}`;
}

/** The history in a few lines: enough to say "lo de siempre", short enough to stay cheap. */
export function renderVehicleHistory(vehicle: Vehicle, timeline: VehicleTimeline): string {
  const orders = timeline.orders.slice(0, MAX_HISTORY_ORDERS).map((order) => {
    const odometer = order.odometerIn === null ? '' : ` at ${String(order.odometerIn)}`;
    const items = order.items.map((item) => item.description).join(', ') || 'no items';
    const complaint = order.complaint ? ` — asked: ${order.complaint}` : '';
    return `- ${dayOf(order.openedAt)}${odometer} (${order.status}): ${items}${complaint}`;
  });
  const upcoming = (timeline.upcoming ?? []).map((due) => {
    const when = [
      due.dueOdometer === null ? null : `at ${String(due.dueOdometer)}`,
      due.dueDate === null ? null : `by ${due.dueDate}`,
    ]
      .filter(Boolean)
      .join(' or ');
    return `- ${due.serviceType.name} ${when} (${due.status})`;
  });
  return [
    `Vehicle: ${describeVehicleForPrompt(vehicle)}`,
    `Visits: ${String(timeline.totals.visitCount)} completed.`,
    orders.length ? `Recent orders:\n${orders.join('\n')}` : 'No orders yet.',
    upcoming.length ? `Maintenance coming up:\n${upcoming.join('\n')}` : null,
  ]
    .filter(Boolean)
    .join('\n');
}
