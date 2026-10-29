import { z } from 'zod';

import type { ModelImage, StructuredModels } from '../assistant/index.js';
import type { AuthContext } from '../domain/auth.js';
import type { Part, ServiceType } from '../domain/catalog.js';
import {
  DICTATION_PROFILES,
  renderAnswers,
  renderFormState,
  transcriptionContextOf,
  type IntakeAnswers,
  type IntakeFormState,
  type DictationProfileId,
} from '../domain/dictation-profiles/index.js';
import {
  AgentDraftSchema,
  MAX_INTAKE_PHOTOS,
  resolveProposal,
  type AgentDraft,
  type IntakeDraft,
  type IntakeProposal,
  type IntakeUsage,
} from '../domain/intake-draft.js';
import { renderLearnedExamples, type LearnedReception } from '../domain/intake-learning.js';
import {
  describeVehicleForPrompt,
  renderShopPrompt,
  renderVehicleHistory,
} from '../domain/intake-prompt.js';
import { combineDictation, intakeAudioKey, transcriptionTerms } from '../domain/transcription.js';
import type { Vehicle } from '../domain/vehicle.js';
import {
  AiDraftFailedError,
  NotFoundError,
  TranscriptionFailedError,
  ValidationError,
} from '../errors.js';
import { blankToNull } from '../lib/text.js';
import type { IntakeDraftRepository } from '../repositories/intake-drafts/index.js';
import type { PartRepository } from '../repositories/parts/index.js';
import type { RepairTemplateRepository } from '../repositories/repair-templates/index.js';
import type { ServiceTypeRepository } from '../repositories/service-types/index.js';
import type { ShopRepository } from '../repositories/shops/index.js';
import type { VehicleRepository } from '../repositories/vehicles/index.js';
import type { PhotoStorage } from '../storage/index.js';
import type { Transcribers } from '../transcription/index.js';

import type { AssistantSettingsService, ReceptionSettings } from './assistant-settings.service.js';
import { searchPartsForModel } from './assistant-tools.js';
import type { IntakeLearningService } from './intake-learning.service.js';
import type { PlanUsageService } from './plan-usage.service.js';
import type { VehicleHistoryService } from './vehicle-history.service.js';

/** Enough for any shop's list of services; the prompt stays a few thousand tokens. */
const MAX_PROMPT_SERVICES = 300;
const MAX_PROMPT_TEMPLATES = 50;
const MAX_PLATE_MATCHES = 5;
/** The parts most worth spelling right; the provider's term list is short anyway. */
const MAX_TERM_PARTS = 30;
const AUDIO_PURGE_BATCH = 100;

export interface IntakeDraftRequest {
  text: string;
  /** The vehicle the person already picked, if any. */
  vehicleId: string | null;
  photos: ModelImage[];
  /** A voice note, transcribed by the shop's provider before Claude reads it. */
  audio: IntakeVoiceNote | null;
  /** What the person already typed in the form, so the draft builds on it. */
  formState?: IntakeFormState | undefined;
  /** What the person answered to the questions a previous draft asked. */
  answers?: IntakeAnswers | undefined;
}

export interface IntakeVoiceNote {
  data: Uint8Array;
  /** A base type from domain/transcription.ts, without codecs. */
  contentType: string;
}

interface IntakeDraftDependencies {
  settings: Pick<AssistantSettingsService, 'forReception' | 'forTranscription'>;
  models: StructuredModels;
  transcribers: Transcribers;
  storage: Pick<PhotoStorage, 'put' | 'remove'>;
  shops: Pick<ShopRepository, 'findProfile'>;
  vehicles: Pick<VehicleRepository, 'list' | 'findById'>;
  serviceTypes: Pick<ServiceTypeRepository, 'list' | 'findById'>;
  parts: Pick<PartRepository, 'list' | 'findById'>;
  templates: Pick<RepairTemplateRepository, 'list'>;
  history: Pick<VehicleHistoryService, 'timeline'>;
  learning: Pick<IntakeLearningService, 'examples'>;
  /** The month's AI credits; a call that does not fit is refused before it is made. */
  credits?: Pick<PlanUsageService, 'assertCanSpendAiCredits'> | undefined;
}

const PlateInput = z.object({ plate: z.string() });
const VehicleIdInput = z.object({ vehicleId: z.string() });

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
    if (text === '' && request.photos.length === 0 && !request.audio) {
      throw new ValidationError('Write what the vehicle comes for, record it or add a photo');
    }
    if (request.photos.length > MAX_INTAKE_PHOTOS) {
      throw new ValidationError(`A reception takes up to ${String(MAX_INTAKE_PHOTOS)} photos`);
    }
    // The model's key first: without it, transcribing would be paid for nothing.
    const reception = await this.dependencies.settings.forReception(auth.shopId);
    await this.dependencies.credits?.assertCanSpendAiCredits(auth.shopId, 'reception');
    const transcript = request.audio
      ? blankToNull(await this.transcribe(auth.shopId, request.audio, 'intake'))
      : null;
    if (request.audio && transcript === null && text === '' && request.photos.length === 0) {
      throw new TranscriptionFailedError('nothing was heard in the voice note');
    }
    const { proposal, usage } = await this.prepare(auth, reception, {
      ...request,
      text: combineDictation(transcript, text),
    });
    const draft = await this.repository.create(auth.shopId, {
      ...usage,
      createdById: auth.userId,
      text,
      transcript,
      photoCount: request.photos.length,
      proposal,
    });
    if (request.audio) {
      await this.keepVoiceNote(auth.shopId, draft.id, request.audio);
    }
    return draft;
  }

  /** What a dictation says, not kept; the profile tells the provider which view is talking. */
  async transcribeSample(
    auth: AuthContext,
    audio: IntakeVoiceNote,
    profile: DictationProfileId | null = null
  ): Promise<string> {
    return this.transcribe(auth.shopId, audio, profile);
  }

  /** Removes voice notes older than the retention, files first; the transcripts stay. */
  async purgeExpiredAudio(retentionDays: number, now = new Date()): Promise<number> {
    const before = new Date(now.getTime() - retentionDays * 24 * 60 * 60 * 1000);
    let purged = 0;
    for (;;) {
      const expired = await this.repository.findAudioBefore(before, AUDIO_PURGE_BATCH);
      if (expired.length === 0) {
        return purged;
      }
      await this.dependencies.storage.remove(expired.map((audio) => audio.key));
      await this.repository.clearAudio(expired.map((audio) => audio.id));
      purged += expired.length;
    }
  }

  /** The owner's "Probar": a draft from a sample text, shown and not kept. */
  async preview(auth: AuthContext, text: string): Promise<IntakeProposal> {
    const sample = blankToNull(text);
    if (sample === null) {
      throw new ValidationError('Write a sample reception to try');
    }
    const reception = await this.dependencies.settings.forReception(auth.shopId);
    const { proposal } = await this.prepare(auth, reception, {
      text: sample,
      vehicleId: null,
      photos: [],
    });
    return proposal;
  }

  private async transcribe(
    shopId: string,
    audio: IntakeVoiceNote,
    profile: DictationProfileId | null
  ): Promise<string> {
    const { settings, transcribers, serviceTypes, parts } = this.dependencies;
    const access = await settings.forTranscription(shopId);
    const [servicePage, partPage] = await Promise.all([
      serviceTypes.list(shopId, { page: 1, pageSize: MAX_PROMPT_SERVICES }),
      parts.list(shopId, { page: 1, pageSize: MAX_TERM_PARTS }),
    ]);
    return transcribers[access.provider].transcribe({
      apiKey: access.apiKey,
      model: access.model,
      audio: audio.data,
      contentType: audio.contentType,
      context: transcriptionContextOf(profile),
      terms: transcriptionTerms({
        vocabulary: access.vocabulary,
        catalog: [
          ...servicePage.data.map((service) => service.name),
          ...partPage.data.map((part) => part.name),
        ],
      }),
    });
  }

  /** The voice note stays for listening again; without the bucket, the transcript is enough. */
  private async keepVoiceNote(shopId: string, draftId: string, audio: IntakeVoiceNote) {
    const key = intakeAudioKey(shopId, draftId, audio.contentType);
    try {
      await this.dependencies.storage.put(key, audio.data, audio.contentType);
      await this.repository.attachAudio(shopId, draftId, { key, contentType: audio.contentType });
    } catch (error) {
      console.error(`The voice note of draft ${draftId} was not kept:`, error);
    }
  }

  private async prepare(
    auth: AuthContext,
    reception: ReceptionSettings,
    request: Omit<IntakeDraftRequest, 'audio'>
  ): Promise<{ proposal: IntakeProposal; usage: IntakeUsage }> {
    const { models, shops, vehicles, serviceTypes, templates } = this.dependencies;
    const { shopId } = auth;
    const chosen = request.vehicleId ? await vehicles.findById(shopId, request.vehicleId) : null;
    if (request.vehicleId && !chosen) {
      throw new NotFoundError('Vehicle', request.vehicleId);
    }
    const [shop, servicePage, templatePage, chosenHistory, examples] = await Promise.all([
      shops.findProfile(shopId),
      serviceTypes.list(shopId, { page: 1, pageSize: MAX_PROMPT_SERVICES }),
      templates.list(shopId, { page: 1, pageSize: MAX_PROMPT_TEMPLATES }),
      chosen ? this.historyOf(auth, chosen) : null,
      this.learnedExamples(shopId),
    ]);
    if (!shop) {
      throw new NotFoundError('Shop', shopId);
    }

    const profile = DICTATION_PROFILES.intake;
    const result = await models[reception.provider].generate({
      apiKey: reception.apiKey,
      model: reception.model,
      system: {
        base: profile.instructions,
        shop: renderShopPrompt({
          shopName: shop.name,
          currency: shop.currency,
          serviceTypes: servicePage.data,
          templates: templatePage.data,
          instructions: reception.instructions,
          vocabulary: reception.vocabulary,
        }),
        examples: renderLearnedExamples(examples),
      },
      tools: profile.tools,
      outputSchema: profile.outputSchema,
      message: {
        text: [
          chosenHistory
            ? `The front desk already picked this vehicle (use its id):\n${chosenHistory}`
            : null,
          renderFormState(request.formState),
          renderAnswers(request.answers),
          `The front desk wrote or dictated:\n${request.text || '(nothing; only photos)'}`,
        ]
          .filter(Boolean)
          .join('\n\n'),
        // A model that cannot read photos gets the text alone; the owner was told when picking it.
        images: reception.readsImages ? request.photos : [],
      },
      runTool: (name, input) => this.runTool(auth, name, input),
      failure: (reason) => new AiDraftFailedError(reason),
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

  /** The shop's own examples help, but a reception never fails for want of them. */
  private async learnedExamples(shopId: string): Promise<LearnedReception[]> {
    try {
      return await this.dependencies.learning.examples(shopId);
    } catch (error) {
      console.error(`The learned examples of shop ${shopId} were not read:`, error);
      return [];
    }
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
      case 'search_parts':
        return searchPartsForModel(parts, shopId, input);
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
