import type { StructuredModels } from '../assistant/index.js';
import type { AuthContext } from '../domain/auth.js';
import type { Part, ServiceType } from '../domain/catalog.js';
import {
  DICTATION_PROFILES,
  DiagnosisDraftSchema,
  clampDiagnosisDraft,
  renderDiagnosisMessage,
  renderDiagnosisShopPrompt,
  resolveDiagnosis,
  type DiagnosisDraft,
  type DiagnosisSuggestion,
  type ServedDictationProfileId,
} from '../domain/dictation-profiles/index.js';
import { renderVehicleHistory } from '../domain/intake-prompt.js';
import { AiDictationFailedError, NotFoundError, ValidationError } from '../errors.js';
import { blankToNull } from '../lib/text.js';
import type { DictationRunRepository } from '../repositories/dictation-runs/index.js';
import type { PartRepository } from '../repositories/parts/index.js';
import type { ServiceOrderIntakeRepository } from '../repositories/service-order-intakes/index.js';
import type { ServiceOrderRepository } from '../repositories/service-orders/index.js';
import type { ServiceTypeRepository } from '../repositories/service-types/index.js';
import type { ShopRepository } from '../repositories/shops/index.js';
import type { VehicleRepository } from '../repositories/vehicles/index.js';

import type { AssistantSettingsService } from './assistant-settings.service.js';
import { searchPartsForModel } from './assistant-tools.js';
import type { PlanUsageService } from './plan-usage.service.js';
import type { VehicleHistoryService } from './vehicle-history.service.js';

/** Enough for any shop's list of services; the prompt stays a few thousand tokens. */
const MAX_PROMPT_SERVICES = 300;

export interface DiagnosisDictationRequest {
  /** What the mechanic said, already text. */
  text: string;
  /** The order being diagnosed: the server reads its context, the browser sends none. */
  orderId: string;
}

interface DictationDependencies {
  settings: Pick<AssistantSettingsService, 'forReception'>;
  models: StructuredModels;
  shops: Pick<ShopRepository, 'findProfile'>;
  orders: Pick<ServiceOrderRepository, 'findById'>;
  intakes: Pick<ServiceOrderIntakeRepository, 'find'>;
  vehicles: Pick<VehicleRepository, 'findById'>;
  serviceTypes: Pick<ServiceTypeRepository, 'list' | 'findById'>;
  parts: Pick<PartRepository, 'list' | 'findById'>;
  history: Pick<VehicleHistoryService, 'timeline'>;
  /** The month's AI credits; a call that does not fit is refused before it is made. */
  credits?: Pick<PlanUsageService, 'assertCanSpendAiCredits'> | undefined;
}

/**
 * Runs the dictation profiles that complete a view of the app, not the reception: it reads
 * what the view holds, lets Claude propose with the shop's key and catalog, checks the answer
 * against the shop's data and records what the run cost. It only proposes; the person saves.
 */
export class DictationService {
  constructor(
    private readonly repository: Pick<DictationRunRepository, 'create'>,
    private readonly dependencies: DictationDependencies
  ) {}

  async run(
    auth: AuthContext,
    profileId: ServedDictationProfileId,
    request: DiagnosisDictationRequest
  ): Promise<DiagnosisSuggestion> {
    const { settings, models, shops, orders, intakes, vehicles, serviceTypes, history } =
      this.dependencies;
    const { shopId } = auth;
    const text = blankToNull(request.text);
    if (text === null) {
      throw new ValidationError('Dictate or write what you found');
    }
    // The model's key first: without it, nothing else is worth reading.
    const access = await settings.forReception(shopId);
    await this.dependencies.credits?.assertCanSpendAiCredits(shopId, 'diagnosis');
    const order = await orders.findById(shopId, request.orderId);
    if (!order) {
      throw new NotFoundError('ServiceOrder', request.orderId);
    }
    const vehicle = await vehicles.findById(shopId, order.vehicle.id);
    if (!vehicle) {
      throw new NotFoundError('Vehicle', order.vehicle.id);
    }
    const [shop, servicePage, intake, timeline] = await Promise.all([
      shops.findProfile(shopId),
      serviceTypes.list(shopId, { page: 1, pageSize: MAX_PROMPT_SERVICES }),
      intakes.find(shopId, order.id),
      history.timeline(shopId, vehicle.id, auth.modules),
    ]);
    if (!shop) {
      throw new NotFoundError('Shop', shopId);
    }

    const profile = DICTATION_PROFILES[profileId];
    const result = await models[access.provider].generate({
      apiKey: access.apiKey,
      model: access.model,
      system: {
        base: profile.instructions,
        shop: renderDiagnosisShopPrompt({
          shopName: shop.name,
          currency: shop.currency,
          serviceTypes: servicePage.data,
          instructions: access.instructions,
          vocabulary: access.vocabulary,
        }),
        examples: null,
      },
      tools: profile.tools,
      outputSchema: profile.outputSchema,
      message: {
        text: renderDiagnosisMessage(
          {
            vehicleHistory: renderVehicleHistory(vehicle, timeline),
            odometer: order.odometerIn,
            warningLights: intake?.warningLights ?? [],
            complaint: order.complaint,
            diagnosis: order.diagnosis,
            items: order.items.map((item) => item.description),
          },
          text
        ),
        images: [],
      },
      runTool: (name, input) => this.runTool(shopId, name, input),
      failure: (reason) => new AiDictationFailedError(reason),
    });

    const run = { ...result.usage, profile: profileId, createdById: auth.userId };
    const parsed = DiagnosisDraftSchema.safeParse(clampDiagnosisDraft(result.output));
    if (!parsed.success) {
      console.error('The assistant answered outside the diagnosis schema:', parsed.error.issues);
      // The tokens were spent even though the answer is unusable, so the usage counts them. The
      // answer's error is the one the shop needs: a failed write is logged, never what they get.
      await this.repository.create(shopId, run).catch((error: unknown) => {
        console.warn('Recording the failed dictation run failed', error);
      });
      throw new AiDictationFailedError('the answer was not a diagnosis');
    }
    const suggestion = resolveDiagnosis(parsed.data, {
      serviceTypes: await this.serviceTypesFor(shopId, parsed.data, servicePage.data),
      parts: await this.partsFor(shopId, parsed.data),
    });
    await this.repository.create(shopId, run);
    return suggestion;
  }

  /** The tools Claude may call: lookups in this shop only, never a write. */
  private runTool(shopId: string, name: string, input: unknown): Promise<string> {
    if (name === 'search_parts') {
      return searchPartsForModel(this.dependencies.parts, shopId, input);
    }
    return Promise.reject(new Error(`There is no tool called ${name}.`));
  }

  /** The services the prompt listed, plus any other id the answer used that is the shop's. */
  private async serviceTypesFor(
    shopId: string,
    draft: DiagnosisDraft,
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

  private async partsFor(shopId: string, draft: DiagnosisDraft): Promise<Map<string, Part>> {
    const parts = await Promise.all(
      idsOf(draft, 'part').map((id) => this.dependencies.parts.findById(shopId, id))
    );
    return new Map(parts.flatMap((part) => (part ? [[part.id, part] as const] : [])));
  }
}

function idsOf(draft: DiagnosisDraft, kind: 'labor' | 'part'): string[] {
  return [
    ...new Set(draft.suggestedItems.flatMap((item) => (item.kind === kind ? [item.id] : []))),
  ];
}
