import { z } from 'zod';

import type { Part, ServiceType } from './catalog.js';
import type { RepairTemplate } from './repair-template.js';
import {
  FUEL_LEVELS,
  normalizeWarningLights,
  WARNING_LIGHTS,
  type FuelLevel,
  type WarningLight,
} from './service-order-intake.js';
import type { ServiceOrderItemKind } from './service-order.js';
import { VEHICLE_TYPES, type Vehicle, type VehicleType } from './vehicle.js';

/**
 * A reception the assistant prepared from what the front desk wrote and photographed. It only
 * proposes: the person corrects it and opens the order with the endpoints that already exist.
 */

export const MAX_INTAKE_TEXT_LENGTH = 4000;
export const MAX_INTAKE_PHOTOS = 10;

/** The fields the assistant can fill in, so the web marks the ones it guessed. */
export const INFERABLE_FIELDS = [
  'vehicle',
  'odometer',
  'complaint',
  'fuelLevel',
  'priorDamage',
  'belongings',
  'warningLights',
  'observations',
  'items',
] as const;

export type InferableField = (typeof INFERABLE_FIELDS)[number];

const nullableText = z.string().nullable();

/** What Claude answers, checked again here: a schema guarantees the shape, not the sense. */
export const AgentDraftSchema = z.object({
  vehicle: z.object({
    vehicleId: nullableText,
    plate: nullableText,
    make: nullableText,
    model: nullableText,
    year: z.number().int().nullable(),
    type: z.enum(VEHICLE_TYPES).nullable(),
  }),
  odometer: z.number().nullable(),
  complaint: nullableText,
  notes: nullableText,
  intake: z.object({
    fuelLevel: z.enum(FUEL_LEVELS as [FuelLevel, ...FuelLevel[]]).nullable(),
    priorDamage: nullableText,
    belongings: nullableText,
    warningLights: z.array(z.string()),
    observations: nullableText,
  }),
  items: z.array(
    z.object({
      kind: z.enum(['labor', 'part']),
      catalogId: nullableText,
      description: z.string(),
      quantity: z.number(),
    })
  ),
  repairTemplateId: nullableText,
  questions: z.array(z.string()),
  inferredFields: z.array(z.string()),
});

export type AgentDraft = z.infer<typeof AgentDraftSchema>;

const nullable = (schema: Record<string, unknown>) => ({ anyOf: [schema, { type: 'null' }] });
const text = { type: 'string' };
export const jsonObject = (properties: Record<string, unknown>) => ({
  type: 'object',
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});

/** The same shape as AgentDraftSchema, as the JSON schema Claude's structured output takes. */
export const AGENT_DRAFT_JSON_SCHEMA = jsonObject({
  vehicle: jsonObject({
    vehicleId: {
      ...nullable(text),
      description: 'Id from find_vehicle_by_plate, only for an exact plate match',
    },
    plate: nullable(text),
    make: nullable(text),
    model: nullable(text),
    year: nullable({ type: 'integer' }),
    type: nullable({ type: 'string', enum: [...VEHICLE_TYPES] }),
  }),
  odometer: { ...nullable({ type: 'integer' }), description: 'Reading at reception' },
  complaint: { ...nullable(text), description: 'What the customer asks for, in their words' },
  notes: { ...nullable(text), description: 'Internal notes for the shop' },
  intake: jsonObject({
    fuelLevel: nullable({ type: 'string', enum: [...FUEL_LEVELS] }),
    priorDamage: nullable(text),
    belongings: nullable(text),
    warningLights: { type: 'array', items: { type: 'string', enum: [...WARNING_LIGHTS] } },
    observations: nullable(text),
  }),
  items: {
    type: 'array',
    items: jsonObject({
      kind: { type: 'string', enum: ['labor', 'part'] },
      catalogId: {
        ...nullable(text),
        description: 'The service or part id from the catalog; null for something not in it',
      },
      description: text,
      quantity: { type: 'number' },
    }),
  },
  repairTemplateId: nullable(text),
  questions: {
    type: 'array',
    items: text,
    description: 'What to ask the customer or the front desk before opening the order',
  },
  inferredFields: {
    type: 'array',
    items: { type: 'string', enum: [...INFERABLE_FIELDS] },
    description: 'Fields filled from photos or context rather than from what was said',
  },
});

export interface IntakeProposalItem {
  kind: ServiceOrderItemKind;
  serviceTypeId: string | null;
  partId: string | null;
  description: string;
  quantity: number;
  /** The catalog's price; null for something new, which the person prices. */
  unitPrice: number | null;
}

/** The draft as the web shows it: references checked and prices from the catalog. */
export interface IntakeProposal {
  /** A vehicle of the shop, when the assistant found the plate. */
  vehicle: Pick<Vehicle, 'id' | 'make' | 'model' | 'plate'> | null;
  /** What it read about a vehicle it did not find, for registering it. */
  vehicleHint: {
    plate: string | null;
    make: string | null;
    model: string | null;
    year: number | null;
    type: VehicleType | null;
  } | null;
  odometer: number | null;
  complaint: string | null;
  notes: string | null;
  intake: {
    fuelLevel: FuelLevel | null;
    priorDamage: string | null;
    belongings: string | null;
    warningLights: WarningLight[];
    observations: string | null;
  };
  items: IntakeProposalItem[];
  repairTemplate: Pick<RepairTemplate, 'id' | 'name'> | null;
  questions: string[];
  inferredFields: InferableField[];
}

export interface IntakeDraft {
  id: string;
  shopId: string;
  /** What the person typed. */
  text: string;
  /** What their voice note said, when they recorded one. */
  transcript: string | null;
  photoCount: number;
  proposal: IntakeProposal;
  serviceOrderId: string | null;
  createdAt: Date;
}

/** What the call cost, kept with the draft. */
export interface IntakeUsage {
  model: string;
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
}

/** What resolving a draft looks up in the shop's data. */
export interface ProposalLookups {
  vehicle: Vehicle | null;
  serviceTypes: ReadonlyMap<string, ServiceType>;
  parts: ReadonlyMap<string, Part>;
  templates: ReadonlyMap<string, RepairTemplate>;
}

const clean = (value: string | null): string | null => {
  const trimmed = value?.trim() ?? '';
  return trimmed === '' ? null : trimmed;
};

/**
 * Turns Claude's answer into a proposal the shop can trust: ids that are not the shop's are
 * dropped, prices come from the catalog and never from the model, and an item without a
 * catalog match stays as "new, no price".
 */
export function resolveProposal(draft: AgentDraft, lookups: ProposalLookups): IntakeProposal {
  const { vehicle } = lookups;
  const template = draft.repairTemplateId
    ? lookups.templates.get(draft.repairTemplateId)
    : undefined;
  const hint = {
    plate: clean(draft.vehicle.plate),
    make: clean(draft.vehicle.make),
    model: clean(draft.vehicle.model),
    year: draft.vehicle.year,
    type: draft.vehicle.type,
  };
  return {
    vehicle: vehicle
      ? { id: vehicle.id, make: vehicle.make, model: vehicle.model, plate: vehicle.plate }
      : null,
    vehicleHint: vehicle || Object.values(hint).every((value) => value === null) ? null : hint,
    odometer: draft.odometer !== null && draft.odometer >= 0 ? Math.round(draft.odometer) : null,
    complaint: clean(draft.complaint),
    notes: clean(draft.notes),
    intake: {
      fuelLevel: draft.intake.fuelLevel,
      priorDamage: clean(draft.intake.priorDamage),
      belongings: clean(draft.intake.belongings),
      warningLights: normalizeWarningLights(draft.intake.warningLights),
      observations: clean(draft.intake.observations),
    },
    items: draft.items.flatMap((item) => resolveItem(item, lookups)),
    repairTemplate: template ? { id: template.id, name: template.name } : null,
    questions: draft.questions.map((question) => question.trim()).filter(Boolean),
    inferredFields: INFERABLE_FIELDS.filter((field) => draft.inferredFields.includes(field)),
  };
}

function resolveItem(item: AgentDraft['items'][number], lookups: ProposalLookups) {
  const quantity = item.quantity > 0 ? Math.round(item.quantity * 100) / 100 : 1;
  if (item.kind === 'labor') {
    const serviceType = item.catalogId ? lookups.serviceTypes.get(item.catalogId) : undefined;
    return withDescription({
      kind: 'labor' as const,
      serviceTypeId: serviceType?.id ?? null,
      partId: null,
      description: serviceType?.name ?? item.description,
      quantity,
      unitPrice: serviceType?.defaultLaborPrice ?? null,
    });
  }
  const part = item.catalogId ? lookups.parts.get(item.catalogId) : undefined;
  return withDescription({
    kind: 'part' as const,
    serviceTypeId: null,
    partId: part?.id ?? null,
    description: part?.name ?? item.description,
    quantity,
    unitPrice: part?.unitPrice ?? null,
  });
}

/** An item nobody can name is not worth showing. */
function withDescription(item: IntakeProposalItem): IntakeProposalItem[] {
  const description = item.description.trim();
  return description === '' ? [] : [{ ...item, description }];
}
