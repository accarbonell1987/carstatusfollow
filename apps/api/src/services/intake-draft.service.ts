import { z } from 'zod';

import type { IntakeImage, IntakeModel } from '../assistant/index.js';
import type { AuthContext } from '../domain/auth.js';
import type { Part, ServiceType } from '../domain/catalog.js';
import {
  AGENT_DRAFT_JSON_SCHEMA,
  AgentDraftSchema,
  MAX_INTAKE_PHOTOS,
  resolveProposal,
  type AgentDraft,
  type IntakeDraft,
  type IntakeProposal,
  type IntakeUsage,
} from '../domain/intake-draft.js';
import {
  describeVehicleForPrompt,
  INTAKE_BASE_PROMPT,
  INTAKE_TOOLS,
  renderShopPrompt,
  renderVehicleHistory,
} from '../domain/intake-prompt.js';
import type { Vehicle } from '../domain/vehicle.js';
import { AiDraftFailedError, NotFoundError, ValidationError } from '../errors.js';
import { blankToNull } from '../lib/text.js';
import type { IntakeDraftRepository } from '../repositories/intake-drafts/index.js';
import type { PartRepository } from '../repositories/parts/index.js';
import type { RepairTemplateRepository } from '../repositories/repair-templates/index.js';
import type { ServiceTypeRepository } from '../repositories/service-types/index.js';
import type { ShopRepository } from '../repositories/shops/index.js';
import type { VehicleRepository } from '../repositories/vehicles/index.js';

import type { AssistantSettingsService } from './assistant-settings.service.js';
import type { VehicleHistoryService } from './vehicle-history.service.js';

/** Enough for any shop's list of services; the prompt stays a few thousand tokens. */
const MAX_PROMPT_SERVICES = 300;
const MAX_PROMPT_TEMPLATES = 50;
const MAX_PLATE_MATCHES = 5;
const MAX_PART_MATCHES = 15;

export interface IntakeDraftRequest {
  text: string;
  /** The vehicle the person already picked, if any. */
  vehicleId: string | null;
  photos: IntakeImage[];
}

interface IntakeDraftDependencies {
  settings: Pick<AssistantSettingsService, 'forReception'>;
  model: IntakeModel;
  shops: Pick<ShopRepository, 'findProfile'>;
  vehicles: Pick<VehicleRepository, 'list' | 'findById'>;
  serviceTypes: Pick<ServiceTypeRepository, 'list' | 'findById'>;
  parts: Pick<PartRepository, 'list' | 'findById'>;
  templates: Pick<RepairTemplateRepository, 'list'>;
  history: Pick<VehicleHistoryService, 'timeline'>;
}

const PlateInput = z.object({ plate: z.string() });
const VehicleIdInput = z.object({ vehicleId: z.string() });
const QueryInput = z.object({ query: z.string() });

/**
 * Prepares receptions with the shop's assistant: gathers the shop's catalog and instructions,
 * lets Claude look up vehicles and parts, and checks what comes back before anyone sees it.
 * Each draft is kept, so it can be compared later with the order the person opened.
 */
export class IntakeDraftService {
  constructor(
    private readonly repository: IntakeDraftRepository,
    private readonly dependencies: IntakeDraftDependencies
  ) {}

  async create(auth: AuthContext, request: IntakeDraftRequest): Promise<IntakeDraft> {
    const text = blankToNull(request.text) ?? '';
    if (text === '' && request.photos.length === 0) {
      throw new ValidationError('Write what the vehicle comes for or add a photo');
    }
    if (request.photos.length > MAX_INTAKE_PHOTOS) {
      throw new ValidationError(`A reception takes up to ${String(MAX_INTAKE_PHOTOS)} photos`);
    }
    const { proposal, usage } = await this.prepare(auth, { ...request, text });
    return this.repository.create(auth.shopId, {
      ...usage,
      createdById: auth.userId,
      text,
      photoCount: request.photos.length,
      proposal,
    });
  }

  /** The owner's "Probar": a draft from a sample text, shown and not kept. */
  async preview(auth: AuthContext, text: string): Promise<IntakeProposal> {
    const sample = blankToNull(text);
    if (sample === null) {
      throw new ValidationError('Write a sample reception to try');
    }
    const { proposal } = await this.prepare(auth, { text: sample, vehicleId: null, photos: [] });
    return proposal;
  }

  private async prepare(
    auth: AuthContext,
    request: IntakeDraftRequest
  ): Promise<{ proposal: IntakeProposal; usage: IntakeUsage }> {
    const { settings, model, shops, vehicles, serviceTypes, templates } = this.dependencies;
    const { shopId } = auth;
    // The key first: without one, nothing else is worth reading.
    const reception = await settings.forReception(shopId);
    const chosen = request.vehicleId ? await vehicles.findById(shopId, request.vehicleId) : null;
    if (request.vehicleId && !chosen) {
      throw new NotFoundError('Vehicle', request.vehicleId);
    }
    const [shop, servicePage, templatePage, chosenHistory] = await Promise.all([
      shops.findProfile(shopId),
      serviceTypes.list(shopId, { page: 1, pageSize: MAX_PROMPT_SERVICES }),
      templates.list(shopId, { page: 1, pageSize: MAX_PROMPT_TEMPLATES }),
      chosen ? this.historyOf(auth, chosen) : null,
    ]);
    if (!shop) {
      throw new NotFoundError('Shop', shopId);
    }

    const result = await model.draft({
      apiKey: reception.apiKey,
      system: {
        base: INTAKE_BASE_PROMPT,
        shop: renderShopPrompt({
          shopName: shop.name,
          currency: shop.currency,
          serviceTypes: servicePage.data,
          templates: templatePage.data,
          instructions: reception.instructions,
          vocabulary: reception.vocabulary,
        }),
      },
      tools: INTAKE_TOOLS,
      outputSchema: AGENT_DRAFT_JSON_SCHEMA,
      message: {
        text: [
          chosenHistory
            ? `The front desk already picked this vehicle (use its id):\n${chosenHistory}`
            : null,
          `The front desk wrote:\n${request.text || '(nothing; only photos)'}`,
        ]
          .filter(Boolean)
          .join('\n\n'),
        images: request.photos,
      },
      runTool: (name, input) => this.runTool(auth, name, input),
    });

    const parsed = AgentDraftSchema.safeParse(result.output);
    if (!parsed.success) {
      console.error('The assistant answered outside the draft schema:', parsed.error.issues);
      throw new AiDraftFailedError('the answer was not a draft');
    }
    const draft = parsed.data;
    const vehicle =
      chosen ??
      (draft.vehicle.vehicleId ? await vehicles.findById(shopId, draft.vehicle.vehicleId) : null);
    const proposal = resolveProposal(draft, {
      vehicle,
      serviceTypes: await this.serviceTypesFor(shopId, draft, servicePage.data),
      parts: await this.partsFor(shopId, draft),
      templates: new Map(templatePage.data.map((template) => [template.id, template])),
    });
    return { proposal, usage: result.usage };
  }

  /** The tools Claude may call: lookups in this shop only, never a write. */
  private async runTool(auth: AuthContext, name: string, input: unknown): Promise<string> {
    const { vehicles, parts } = this.dependencies;
    const { shopId } = auth;
    switch (name) {
      case 'find_vehicle_by_plate': {
        const { plate } = PlateInput.parse(input);
        const page = await vehicles.list(shopId, {
          page: 1,
          pageSize: MAX_PLATE_MATCHES,
          search: plate,
        });
        return page.data.length
          ? page.data.map(describeVehicleForPrompt).join('\n')
          : 'No vehicle of this shop has a plate like that.';
      }
      case 'get_vehicle_history': {
        const { vehicleId } = VehicleIdInput.parse(input);
        const vehicle = await vehicles.findById(shopId, vehicleId);
        if (!vehicle) {
          throw new Error('No vehicle of this shop has that id.');
        }
        return this.historyOf(auth, vehicle);
      }
      case 'search_parts': {
        const { query } = QueryInput.parse(input);
        const page = await parts.list(shopId, {
          page: 1,
          pageSize: MAX_PART_MATCHES,
          search: query,
        });
        return page.data.length
          ? page.data.map(describePart).join('\n')
          : 'No part in the catalog matches that.';
      }
      default:
        throw new Error(`There is no tool called ${name}.`);
    }
  }

  private async historyOf(auth: AuthContext, vehicle: Vehicle): Promise<string> {
    const timeline = await this.dependencies.history.timeline(
      auth.shopId,
      vehicle.id,
      auth.modules
    );
    return renderVehicleHistory(vehicle, timeline);
  }

  /** The services the prompt listed, plus any other id the answer used that is the shop's. */
  private async serviceTypesFor(
    shopId: string,
    draft: AgentDraft,
    listed: readonly ServiceType[]
  ): Promise<Map<string, ServiceType>> {
    const found = new Map(listed.map((service) => [service.id, service]));
    const missing = idsOf(draft, 'labor').filter((id) => !found.has(id));
    const extra = await Promise.all(
      missing.map((id) => this.dependencies.serviceTypes.findById(shopId, id))
    );
    for (const service of extra) {
      if (service) {
        found.set(service.id, service);
      }
    }
    return found;
  }

  private async partsFor(shopId: string, draft: AgentDraft): Promise<Map<string, Part>> {
    const parts = await Promise.all(
      idsOf(draft, 'part').map((id) => this.dependencies.parts.findById(shopId, id))
    );
    return new Map(parts.flatMap((part) => (part ? [[part.id, part] as const] : [])));
  }
}

function idsOf(draft: AgentDraft, kind: 'labor' | 'part'): string[] {
  return [
    ...new Set(
      draft.items.flatMap((item) => (item.kind === kind && item.catalogId ? [item.catalogId] : []))
    ),
  ];
}

function describePart(part: Part): string {
  return [part.id, part.name, part.brand, part.sku].filter(Boolean).join(' | ');
}
