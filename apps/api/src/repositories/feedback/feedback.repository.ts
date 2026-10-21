import type { Feedback, FeedbackStatus, NewFeedback } from '../../domain/feedback.js';

export interface FeedbackListFilter {
  status?: FeedbackStatus | undefined;
  limit: number;
}

/** Comments from every shop: written by its people, read only from Corehub's backoffice. */
export interface FeedbackRepository {
  create(feedback: NewFeedback): Promise<Feedback>;
  /** Newest first, across every shop. */
  list(filter: FeedbackListFilter): Promise<Feedback[]>;
  /** Null when there is no such comment. */
  setStatus(id: string, status: FeedbackStatus): Promise<Feedback | null>;
}
