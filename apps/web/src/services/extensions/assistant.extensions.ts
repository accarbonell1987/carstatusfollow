import type { HttpHelpers } from '@core/core/services';

import type { FormPoster } from './photo.extensions';

import type { DictationProfileId, PreparedPhoto } from '@/shared';
import type {
  AssistantAction,
  AssistantActionUpdate,
  AssistantConversation,
  AssistantMessage,
  AssistantSettings,
  AssistantSettingsUpdate,
  AssistantUsage,
  DiagnosisSuggestion,
  IntakeDraft,
  IntakeFormState,
  IntakeProposal,
} from '@/types/entities';

export interface IntakeDraftRequest {
  text: string;
  photos: PreparedPhoto[];
  /** A recorded voice note, transcribed by the shop's provider. */
  audio: Blob | null;
  /** The vehicle already picked on screen, so the assistant reads its history. */
  vehicleId?: string | null | undefined;
  /** What the person already typed in the form, so the draft builds on it. */
  formState?: IntakeFormState | null | undefined;
  /** What the person answered to the questions of a first draft; only answered ones. */
  answers?: IntakeAnswer[] | undefined;
}

/** One question the assistant asked and what the person answered. */
export interface IntakeAnswer {
  question: string;
  answer: string;
}

/** What each view that dictates to the assistant sends and gets back (POST /dictation/{profile}). */
export interface DictationRuns {
  diagnosis: {
    request: {
      text: string;
      /** The order being diagnosed: the API reads its vehicle, history and what it already says. */
      orderId: string;
    };
    result: DiagnosisSuggestion;
  };
}

// `type`, not `interface`: ServiceExtender requires it (.atl/webapp-architecture.md §4).
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type AssistantExtensions = {
  getSettings: () => Promise<AssistantSettings>;
  updateSettings: (settings: AssistantSettingsUpdate) => Promise<AssistantSettings>;
  /** The owner's "Probar": what it would propose for a sample, not kept. */
  tryOut: (text: string) => Promise<IntakeProposal>;
  /** The owner's try of the voice provider: a sample read aloud, as a playable data: URL. */
  trySpeech: (text: string) => Promise<string>;
  /** The owner's try of the transcription provider: what it heard. */
  tryTranscription: (audio: Blob) => Promise<string>;
  /**
   * A dictation from any microphone, turned into text by the shop's provider; not kept. The
   * profile names the view that is dictating, so the provider hears its words in context.
   */
  transcribe: (audio: Blob, profile?: DictationProfileId) => Promise<string>;
  /** The owner's panel: receptions, what people corrected and tokens, over the last days. */
  getUsage: (days: number) => Promise<AssistantUsage>;
  /**
   * A dictation, already text, completed by the assistant for the view that dictates: it
   * proposes and saves nothing. The reception is not here: it uses `createDraft`.
   */
  dictate: <P extends keyof DictationRuns>(
    profile: P,
    request: DictationRuns[P]['request']
  ) => Promise<DictationRuns[P]['result']>;
  /** A reception from text, a voice note and photos; nothing is created until the order opens. */
  createDraft: (request: IntakeDraftRequest) => Promise<IntakeDraft>;
  /** The person's own chats with the shop assistant, latest first. */
  listConversations: () => Promise<AssistantConversation[]>;
  /** Opens a chat with its first question; the answer comes back in the same call. */
  startConversation: (message: string) => Promise<AssistantThread>;
  getConversation: (id: string) => Promise<AssistantThread>;
  /** A follow-up in an open chat: the API answers with the question and the answer. */
  sendMessage: (id: string, message: string) => Promise<{ messages: AssistantMessage[] }>;
  deleteConversation: (id: string) => Promise<void>;
  /** Records what happened to a proposal: confirmed and run, dismissed, or refused. */
  updateAction: (
    conversationId: string,
    messageId: string,
    actionId: string,
    update: AssistantActionUpdate
  ) => Promise<AssistantAction>;
};

/** A chat and what was said in it. */
export interface AssistantThread {
  conversation: AssistantConversation;
  messages: AssistantMessage[];
}

/** "audio/webm;codecs=opus" → "voice-note.webm": the API reads the type, providers the name. */
function voiceNoteName(audio: Blob): string {
  const subtype = audio.type.split(';')[0]?.split('/')[1] ?? 'webm';
  return `voice-note.${subtype === 'mp4' ? 'm4a' : subtype}`;
}

/** The shop's reception assistant: its settings, the owner's try, and the drafts. */
export function createAssistantExtensions(postForm: FormPoster) {
  return (http: HttpHelpers, basePath: string): AssistantExtensions => ({
    getSettings: () => http.get<AssistantSettings>(`${basePath}/settings`),
    updateSettings: (settings) => http.put<AssistantSettings>(`${basePath}/settings`, settings),
    getUsage: (days) => http.get<AssistantUsage>(`${basePath}/usage`, { days }),
    tryOut: (text) => http.post<IntakeProposal>(`${basePath}/try`, { text }),
    trySpeech: async (text) => {
      const { audio } = await http.post<{ audio: string }>(`${basePath}/try-speech`, { text });
      return audio;
    },
    tryTranscription: async (audio) => {
      const form = new FormData();
      form.append('audio', audio, voiceNoteName(audio));
      const { text } = await postForm<{ text: string }>(`${basePath}/try-transcription`, form);
      return text;
    },
    transcribe: async (audio, profile) => {
      const form = new FormData();
      form.append('audio', audio, voiceNoteName(audio));
      if (profile) {
        form.append('profile', profile);
      }
      const { text } = await postForm<{ text: string }>(`${basePath}/transcribe`, form);
      return text;
    },
    dictate: (profile, request) =>
      http.post<DictationRuns[typeof profile]['result']>(
        `${basePath}/dictation/${profile}`,
        request
      ),
    createDraft: ({ text, photos, audio, vehicleId, formState, answers }) => {
      const form = new FormData();
      form.append('text', text);
      if (vehicleId) {
        form.append('vehicleId', vehicleId);
      }
      if (formState) {
        form.append('formState', JSON.stringify(formState));
      }
      if (answers && answers.length > 0) {
        form.append('answers', JSON.stringify(answers));
      }
      photos.forEach(({ photo }, index) => {
        form.append('photos', photo, `photo-${String(index + 1)}.jpg`);
      });
      if (audio) {
        form.append('audio', audio, voiceNoteName(audio));
      }
      return postForm<IntakeDraft>('/intake-drafts', form);
    },
    listConversations: () => http.get<AssistantConversation[]>(`${basePath}/conversations`),
    startConversation: (message) =>
      http.post<AssistantThread>(`${basePath}/conversations`, { message }),
    getConversation: (id) => http.get<AssistantThread>(`${basePath}/conversations/${id}`),
    sendMessage: (id, message) =>
      http.post<{ messages: AssistantMessage[] }>(`${basePath}/conversations/${id}/messages`, {
        message,
      }),
    deleteConversation: async (id) => {
      await http.delete(`${basePath}/conversations/${id}`);
    },
    updateAction: (conversationId, messageId, actionId, update) =>
      http.patch<AssistantAction>(
        `${basePath}/conversations/${conversationId}/messages/${messageId}/actions/${actionId}`,
        update
      ),
  });
}
