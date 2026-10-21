import type { FeedbackKind } from '@/types/entities';

/** The three buttons the form starts with, in the order people think of them. */
export const feedbackKinds: FeedbackKind[] = ['problem', 'idea', 'praise'];

export const feedbackKindLabels: Record<FeedbackKind, string> = {
  problem: 'Algo no anda',
  idea: 'Tengo una idea',
  praise: 'Me gusta',
};

/** What the feedback dialog hands over: the screenshot as picked, before it is shrunk. */
export interface FeedbackFormData {
  kind: FeedbackKind;
  message: string;
  screenshot: File | null;
}

/** The API's limit; past it the form stops taking text instead of failing on send. */
export const MAX_FEEDBACK_LENGTH = 2000;
