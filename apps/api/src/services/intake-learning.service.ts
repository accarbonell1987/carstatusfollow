import { sumTokens, taskUsage } from '../domain/assistant-usage.js';
import {
  compareReception,
  MAX_LEARNED_EXAMPLES,
  RECEPTION_WINDOW_MS,
  summarizeUsage,
  type AssistantUsage,
  type ConfirmedReception,
  type LearnedReception,
} from '../domain/intake-learning.js';
import type { AssistantRunRepository } from '../repositories/assistant-runs/index.js';
import type { DictationRunRepository } from '../repositories/dictation-runs/index.js';
import type { IntakeDraftRepository, UnsettledDraft } from '../repositories/intake-drafts/index.js';
import type { ServiceOrderIntakeRepository } from '../repositories/service-order-intakes/index.js';
import type { ServiceOrderRepository } from '../repositories/service-orders/index.js';

/** A busy day of receptions; whatever is left waits for the next look. */
const SETTLE_BATCH = 50;
const DAY_MS = 24 * 60 * 60 * 1000;

interface IntakeLearningDependencies {
  orders: Pick<ServiceOrderRepository, 'findReception'>;
  intakes: Pick<ServiceOrderIntakeRepository, 'find'>;
  /** The diagnosis, the summaries and the questions count in the usage too. */
  dictationRuns?: Pick<DictationRunRepository, 'totalsByModelSince'> | undefined;
  assistantRuns?: Pick<AssistantRunRepository, 'totalsSince'> | undefined;
  now?: (() => Date) | undefined;
}

/**
 * Compares each draft with the order the person opened from it, once the reception is over,
 * and keeps the result: the owner's panel counts it and the next receptions learn from it.
 */
export class IntakeLearningService {
  constructor(
    private readonly repository: IntakeDraftRepository,
    private readonly dependencies: IntakeLearningDependencies
  ) {}

  /** The shop's last confirmed receptions, for the prompt. */
  async examples(shopId: string): Promise<LearnedReception[]> {
    await this.settle(shopId);
    return this.repository.listLearned(shopId, MAX_LEARNED_EXAMPLES);
  }

  /** What the assistant did for the shop in the last days, per task and model. */
  async usage(shopId: string, days: number): Promise<AssistantUsage> {
    await this.settle(shopId);
    const since = new Date(this.now().getTime() - days * DAY_MS);
    const { dictationRuns, assistantRuns } = this.dependencies;
    const [drafts, diagnosis, history] = await Promise.all([
      this.repository.listUsage(shopId, since),
      dictationRuns?.totalsByModelSince(shopId, since) ?? [],
      assistantRuns?.totalsSince(shopId, since) ?? [],
    ]);
    const usage = summarizeUsage(drafts, since);
    const byTask = [
      ...usage.byTask,
      ...taskUsage('diagnosis', diagnosis),
      ...taskUsage(
        'summary',
        history.filter((total) => total.task === 'summary')
      ),
      ...taskUsage(
        'question',
        history.filter((total) => total.task === 'question')
      ),
      ...taskUsage(
        'chat',
        history.filter((total) => total.task === 'chat')
      ),
    ];
    return { ...usage, byTask, tokens: sumTokens(byTask) };
  }

  /** Compares the drafts whose reception ended since the last look. */
  async settle(shopId: string): Promise<number> {
    const usedBefore = new Date(this.now().getTime() - RECEPTION_WINDOW_MS);
    const drafts = await this.repository.listUnsettled(shopId, usedBefore, SETTLE_BATCH);
    for (const draft of drafts) {
      const confirmed = await this.confirmedFor(shopId, draft);
      await this.repository.settle(shopId, draft.id, {
        confirmed,
        corrections: confirmed ? compareReception(draft.proposal, confirmed) : [],
      });
    }
    return drafts.length;
  }

  private async confirmedFor(
    shopId: string,
    draft: UnsettledDraft
  ): Promise<ConfirmedReception | null> {
    const itemsUntil = new Date(draft.usedAt.getTime() + RECEPTION_WINDOW_MS);
    const [order, intake] = await Promise.all([
      this.dependencies.orders.findReception(shopId, draft.serviceOrderId, itemsUntil),
      this.dependencies.intakes.find(shopId, draft.serviceOrderId),
    ]);
    if (!order) {
      return null;
    }
    return {
      ...order,
      intake: {
        fuelLevel: intake?.fuelLevel ?? null,
        priorDamage: intake?.priorDamage ?? null,
        belongings: intake?.belongings ?? null,
        warningLights: intake?.warningLights ?? [],
        observations: intake?.observations ?? null,
      },
    };
  }

  private now(): Date {
    return this.dependencies.now?.() ?? new Date();
  }
}
