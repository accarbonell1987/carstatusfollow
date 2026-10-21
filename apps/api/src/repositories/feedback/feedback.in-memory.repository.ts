import type { Feedback, FeedbackStatus, NewFeedback } from '../../domain/feedback.js';

import type { FeedbackListFilter, FeedbackRepository } from './feedback.repository.js';

/** In-memory implementation for tests; shop names come from `shopNames`, keyed by id. */
export class FeedbackInMemoryRepository implements FeedbackRepository {
  readonly feedback: Feedback[] = [];

  constructor(
    private readonly shopNames: Record<string, string> = {},
    private readonly now: () => Date = () => new Date()
  ) {}

  create(feedback: NewFeedback): Promise<Feedback> {
    const stored: Feedback = {
      ...feedback,
      shopName: this.shopNames[feedback.shopId] ?? feedback.shopId,
      status: 'new',
      createdAt: this.now(),
    };
    this.feedback.push(stored);
    return Promise.resolve(stored);
  }

  list({ status, limit }: FeedbackListFilter): Promise<Feedback[]> {
    const matching = this.feedback
      .filter((entry) => status === undefined || entry.status === status)
      .sort((left, right) => right.createdAt.getTime() - left.createdAt.getTime());
    return Promise.resolve(matching.slice(0, limit));
  }

  setStatus(id: string, status: FeedbackStatus): Promise<Feedback | null> {
    const entry = this.feedback.find((stored) => stored.id === id);
    if (!entry) {
      return Promise.resolve(null);
    }
    entry.status = status;
    return Promise.resolve(entry);
  }
}
