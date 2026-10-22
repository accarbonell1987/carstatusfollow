import type { HttpHelpers } from '@core/core/services';

import type { FormPoster } from './photo.extensions';

import type { PreparedPhoto } from '@/shared';
import type {
  AssistantSettings,
  AssistantSettingsUpdate,
  IntakeDraft,
  IntakeProposal,
} from '@/types/entities';

export interface IntakeDraftRequest {
  text: string;
  photos: PreparedPhoto[];
}

// `type`, not `interface`: ServiceExtender requires it (.atl/webapp-architecture.md §4).
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type AssistantExtensions = {
  getSettings: () => Promise<AssistantSettings>;
  updateSettings: (settings: AssistantSettingsUpdate) => Promise<AssistantSettings>;
  /** The owner's "Probar": what it would propose for a sample, not kept. */
  tryOut: (text: string) => Promise<IntakeProposal>;
  /** A reception from text and photos; nothing is created until the order opens. */
  createDraft: (request: IntakeDraftRequest) => Promise<IntakeDraft>;
};

/** The shop's reception assistant: its settings, the owner's try, and the drafts. */
export function createAssistantExtensions(postForm: FormPoster) {
  return (http: HttpHelpers, basePath: string): AssistantExtensions => ({
    getSettings: () => http.get<AssistantSettings>(`${basePath}/settings`),
    updateSettings: (settings) => http.put<AssistantSettings>(`${basePath}/settings`, settings),
    tryOut: (text) => http.post<IntakeProposal>(`${basePath}/try`, { text }),
    createDraft: ({ text, photos }) => {
      const form = new FormData();
      form.append('text', text);
      photos.forEach(({ photo }, index) => {
        form.append('photos', photo, `photo-${String(index + 1)}.jpg`);
      });
      return postForm<IntakeDraft>('/intake-drafts', form);
    },
  });
}
