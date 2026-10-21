import type { HttpHelpers } from '@core/core/services';

import type { FormPoster } from './photo.extensions';

import type { FeedbackInput, FeedbackReceipt } from '@/types/entities';

// `type`, not `interface`: ServiceExtender requires it (.atl/webapp-architecture.md §4).
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type FeedbackExtensions = {
  send: (input: FeedbackInput) => Promise<FeedbackReceipt>;
};

/** The multipart form both `/feedback` and `/portal/feedback` read. */
export function toFeedbackForm(input: FeedbackInput): FormData {
  const form = new FormData();
  form.append('kind', input.kind);
  form.append('message', input.message);
  form.append('page', input.page);
  if (input.screenshot) {
    form.append('file', input.screenshot, 'screenshot.jpg');
  }
  return form;
}

/** Staff comments about CarStatus, signed in with the hub's session. */
export function createFeedbackExtensions(postForm: FormPoster) {
  return (_http: HttpHelpers, basePath: string): FeedbackExtensions => ({
    send: (input) => postForm<FeedbackReceipt>(basePath, toFeedbackForm(input)),
  });
}
