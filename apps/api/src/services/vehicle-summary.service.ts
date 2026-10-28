import type { SummaryModels } from '../assistant/index.js';
import type { HistoryTask } from '../domain/assistant-usage.js';
import type { AuthContext } from '../domain/auth.js';
import type { IntakeUsage } from '../domain/intake-draft.js';
import { summaryAudioKey } from '../domain/speech.js';
import {
  citedOrders,
  QUESTION_ANSWER_JSON_SCHEMA,
  QUESTION_PROMPT,
  QuestionAnswerSchema,
  type VehicleAnswer,
} from '../domain/vehicle-question.js';
import {
  cleanSummaryAnswer,
  historyFingerprint,
  renderHistoryForSummary,
  SUMMARY_ANSWER_JSON_SCHEMA,
  SUMMARY_PROMPT,
  SummaryAnswerSchema,
  type VehicleSummary,
} from '../domain/vehicle-summary.js';
import {
  AiAnswerFailedError,
  AiSummaryFailedError,
  NothingToSummarizeError,
  NotFoundError,
  ValidationError,
} from '../errors.js';
import { blankToNull } from '../lib/text.js';
import type { AssistantRunRepository } from '../repositories/assistant-runs/index.js';
import type {
  StoredVehicleSummary,
  VehicleSummaryRepository,
} from '../repositories/vehicle-summaries/index.js';
import type { VehicleRepository } from '../repositories/vehicles/index.js';
import type { SpeechAudio, SpeechSynthesizers } from '../speech/index.js';
import type { PhotoStorage } from '../storage/index.js';

import type { AssistantSettingsService } from './assistant-settings.service.js';
import type { VoiceNoteLink } from './service-order-intake.service.js';
import type { VehicleHistoryService } from './vehicle-history.service.js';

interface VehicleSummaryDependencies {
  settings: Pick<AssistantSettingsService, 'forSummary' | 'forSpeech'>;
  models: SummaryModels;
  speech: SpeechSynthesizers;
  storage: Pick<PhotoStorage, 'put' | 'remove' | 'urlFor'>;
  vehicles: Pick<VehicleRepository, 'findById'>;
  history: Pick<VehicleHistoryService, 'timeline'>;
  /** Each call's cost, for the owner's usage panel. */
  runs?: Pick<AssistantRunRepository, 'create'> | undefined;
  now?: (() => Date) | undefined;
}

/**
 * The assistant's summary of a vehicle's history, with the model and key the shop picked for
 * summaries (Claude, OpenAI or DeepSeek), and its reading
 * aloud with the shop's voice provider. Both are kept until the history changes, so asking
 * twice costs once.
 */
export class VehicleSummaryService {
  constructor(
    private readonly repository: VehicleSummaryRepository,
    private readonly dependencies: VehicleSummaryDependencies
  ) {}

  /** The last summary, saying whether the history changed since; null if there is none. */
  async current(auth: AuthContext, vehicleId: string): Promise<VehicleSummary | null> {
    const [stored, { fingerprint }] = await Promise.all([
      this.repository.find(auth.shopId, vehicleId),
      this.readHistory(auth, vehicleId),
    ]);
    return stored ? toSummary(stored, stored.fingerprint === fingerprint) : null;
  }

  /** The summary of the history as it is now; the model is only asked when it changed. */
  async summarize(auth: AuthContext, vehicleId: string): Promise<VehicleSummary> {
    return toSummary(await this.currentStored(auth, vehicleId), true);
  }

  /** The summary read aloud: a link to the stored audio, made the first time it is asked. */
  async listen(auth: AuthContext, vehicleId: string): Promise<VoiceNoteLink> {
    const { storage, settings, speech } = this.dependencies;
    const stored = await this.currentStored(auth, vehicleId);
    if (stored.audioKey) {
      return {
        url: await storage.urlFor(stored.audioKey),
        contentType: stored.audioContentType ?? 'audio/mpeg',
      };
    }
    const access = await settings.forSpeech(auth.shopId);
    const { audio, contentType } = await speech[access.provider].synthesize({
      apiKey: access.apiKey,
      model: access.model,
      voice: access.voice,
      text: spokenText(stored),
    });
    const key = summaryAudioKey(auth.shopId, vehicleId, stored.id);
    await storage.put(key, audio, contentType);
    await this.repository.attachAudio(auth.shopId, stored.id, { key, contentType });
    return { url: await storage.urlFor(key), contentType };
  }

  /** "Preguntale al historial": an answer from the history, citing its orders; not kept. */
  async ask(auth: AuthContext, vehicleId: string, question: string): Promise<VehicleAnswer> {
    const asked = blankToNull(question);
    if (asked === null) {
      throw new ValidationError('Write a question about the history');
    }
    const { rendered, hasVisits, timeline } = await this.readHistory(auth, vehicleId);
    if (!hasVisits) {
      throw new NothingToSummarizeError();
    }
    const { settings, models } = this.dependencies;
    const access = await settings.forSummary(auth.shopId);
    const result = await models[access.provider].summarize({
      apiKey: access.apiKey,
      model: access.model,
      system: QUESTION_PROMPT,
      history: rendered,
      question: asked,
      outputSchema: QUESTION_ANSWER_JSON_SCHEMA,
    });
    await this.record(auth, 'question', result.usage);
    const parsed = QuestionAnswerSchema.safeParse(result.output);
    if (!parsed.success) {
      console.error('The assistant answered outside the question schema:', parsed.error.issues);
      throw new AiAnswerFailedError('the answer did not follow the schema');
    }
    return {
      question: asked,
      answer: parsed.data.answer.trim(),
      orders: citedOrders(parsed.data.orderNumbers, timeline),
    };
  }

  /** The owner's "Probar la voz": a sample read aloud, not kept. */
  async speakSample(auth: AuthContext, text: string): Promise<SpeechAudio> {
    const access = await this.dependencies.settings.forSpeech(auth.shopId);
    return this.dependencies.speech[access.provider].synthesize({
      apiKey: access.apiKey,
      model: access.model,
      voice: access.voice,
      text,
    });
  }

  /**
   * Keeps what a call cost, even when its answer turns out unusable: the tokens were spent. A
   * failed write is logged, never what the person gets.
   */
  private async record(auth: AuthContext, task: HistoryTask, usage: IntakeUsage): Promise<void> {
    await this.dependencies.runs
      ?.create(auth.shopId, { ...usage, task, createdById: auth.userId })
      .catch((error: unknown) => {
        console.warn(`Recording the ${task} run failed`, error);
      });
  }

  private async currentStored(auth: AuthContext, vehicleId: string): Promise<StoredVehicleSummary> {
    const { settings, models, storage } = this.dependencies;
    const [stored, { rendered, fingerprint, hasVisits }] = await Promise.all([
      this.repository.find(auth.shopId, vehicleId),
      this.readHistory(auth, vehicleId),
    ]);
    if (stored?.fingerprint === fingerprint) {
      return stored;
    }
    if (!hasVisits) {
      throw new NothingToSummarizeError();
    }
    const access = await settings.forSummary(auth.shopId);
    const result = await models[access.provider].summarize({
      apiKey: access.apiKey,
      model: access.model,
      system: SUMMARY_PROMPT,
      history: rendered,
      outputSchema: SUMMARY_ANSWER_JSON_SCHEMA,
    });
    await this.record(auth, 'summary', result.usage);
    const parsed = SummaryAnswerSchema.safeParse(result.output);
    if (!parsed.success) {
      console.error('The assistant answered outside the summary schema:', parsed.error.issues);
      throw new AiSummaryFailedError('the answer was not a summary');
    }
    const saved = await this.repository.save(auth.shopId, vehicleId, {
      ...result.usage,
      ...cleanSummaryAnswer(parsed.data),
      fingerprint,
    });
    if (stored?.audioKey) {
      // The old reading tells an old story; losing the file only costs a few bytes.
      await storage.remove([stored.audioKey]).catch((error: unknown) => {
        console.error(`The old summary audio of vehicle ${vehicleId} was not removed:`, error);
      });
    }
    return saved;
  }

  private async readHistory(auth: AuthContext, vehicleId: string) {
    const { vehicles, history, now } = this.dependencies;
    const vehicle = await vehicles.findById(auth.shopId, vehicleId);
    if (!vehicle) {
      throw new NotFoundError('Vehicle', vehicleId);
    }
    const timeline = await history.timeline(auth.shopId, vehicleId, auth.modules);
    const rendered = renderHistoryForSummary(vehicle, timeline, now?.() ?? new Date());
    return {
      rendered,
      timeline,
      fingerprint: historyFingerprint(rendered),
      hasVisits: timeline.orders.length > 0,
    };
  }
}

/** The summary, then its alerts, as one text to read aloud. */
function spokenText(stored: StoredVehicleSummary): string {
  return [stored.text, ...stored.alerts].join(' ');
}

function toSummary(stored: StoredVehicleSummary, isCurrent: boolean): VehicleSummary {
  return {
    id: stored.id,
    vehicleId: stored.vehicleId,
    text: stored.text,
    alerts: stored.alerts,
    isCurrent,
    hasAudio: stored.audioKey !== null,
    createdAt: stored.createdAt,
  };
}
