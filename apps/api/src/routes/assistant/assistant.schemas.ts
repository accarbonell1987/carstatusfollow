import { z } from '@hono/zod-openapi';

import { ASSISTANT_TASKS } from '../../domain/assistant-usage.js';
import {
  MAX_ASSISTANT_INSTRUCTIONS_LENGTH,
  MAX_ASSISTANT_VOCABULARY_LENGTH,
  type AssistantSettings,
} from '../../domain/assistant.js';
import {
  DICTATION_PROFILE_IDS,
  DIAGNOSIS_FINDING_SEVERITIES,
  MAX_DICTATION_TEXT_LENGTH,
  SERVED_DICTATION_PROFILE_IDS,
  type DiagnosisSuggestion,
} from '../../domain/dictation-profiles/index.js';
import { MAX_INTAKE_TEXT_LENGTH } from '../../domain/intake-draft.js';
import { CORRECTABLE_FIELDS, type AssistantUsage } from '../../domain/intake-learning.js';
import { LANGUAGE_PROVIDERS } from '../../domain/language-model.js';
import { MAX_SPEECH_TEXT_LENGTH, SPEECH_PROVIDERS } from '../../domain/speech.js';
import { TRANSCRIPTION_PROVIDERS } from '../../domain/transcription.js';
import { optionalText } from '../../lib/shared-schemas.js';
import { AudioFileSchema, IntakeProposalSchema } from '../intake-drafts/intake-drafts.schemas.js';

const LanguageSettingsSchema = z.object({
  provider: z.enum(LANGUAGE_PROVIDERS),
  model: z.string().nullable().openapi({ description: "Null uses the provider's default" }),
  isConfigured: z.boolean().openapi({
    description:
      "Whether the provider has a key: Claude's, the voice section's OpenAI key, or DeepSeek's",
  }),
});

/** The key itself is never returned: only whether there is one and how it ends. */
export const AssistantSettingsSchema = z
  .object({
    isConfigured: z.boolean(),
    keyHint: z.string().nullable(),
    instructions: z.string().nullable(),
    vocabulary: z.string().nullable(),
    transcription: z.object({
      provider: z.enum(TRANSCRIPTION_PROVIDERS),
      isConfigured: z.boolean().openapi({
        description: 'Whether voice notes can be sent: a provider other than browser, with its key',
      }),
      keyHint: z.string().nullable(),
      model: z.string().nullable().openapi({ description: "Null runs the provider's default" }),
    }),
    speech: z.object({
      provider: z.enum(SPEECH_PROVIDERS),
      isConfigured: z.boolean().openapi({
        description: 'Whether summaries can be read aloud by the API: a provider with a key',
      }),
      keyHint: z.string().nullable(),
      voice: z.string().nullable().openapi({ description: "Null uses the provider's default" }),
      usesTranscriptionKey: z.boolean().openapi({
        description: 'Same provider as voice notes and no key of its own: it uses that one',
      }),
    }),
    reception: LanguageSettingsSchema.openapi({
      description: 'Who completes the reception and the dictations',
    }),
    summary: LanguageSettingsSchema.openapi({
      description: 'Who summarizes histories and answers questions about them',
    }),
    deepseek: z.object({ isConfigured: z.boolean(), keyHint: z.string().nullable() }),
    updatedAt: z.string().datetime().nullable(),
  })
  .openapi('AssistantSettings');

export const AssistantSettingsResponseSchema = z.object({
  success: z.literal(true),
  data: AssistantSettingsSchema,
});

export const UpdateAssistantSettingsSchema = z
  .object({
    apiKey: z.string().trim().max(500).nullable().optional().openapi({
      description: "The shop's Claude key. Left out keeps the current one; null removes it",
    }),
    instructions: optionalText(MAX_ASSISTANT_INSTRUCTIONS_LENGTH),
    vocabulary: optionalText(MAX_ASSISTANT_VOCABULARY_LENGTH),
    transcriptionProvider: z.enum(TRANSCRIPTION_PROVIDERS).optional().openapi({
      description: "Who turns voice notes into text; changing it drops the old provider's key",
    }),
    transcriptionKey: z.string().trim().max(500).nullable().optional().openapi({
      description: "The provider's key. Left out keeps the current one; null removes it",
    }),
    transcriptionModel: optionalText(100),
    speechProvider: z.enum(SPEECH_PROVIDERS).optional().openapi({
      description: "Who reads summaries aloud; changing it drops the old provider's key",
    }),
    speechKey: z.string().trim().max(500).nullable().optional().openapi({
      description:
        "The provider's key. Left out keeps the current one; null removes it. Not needed when voice notes use the same provider",
    }),
    speechVoice: optionalText(50),
    receptionProvider: z.enum(LANGUAGE_PROVIDERS).optional().openapi({
      description: 'Who completes the reception and the dictations; changing it drops the model',
    }),
    receptionModel: optionalText(100),
    summaryProvider: z.enum(LANGUAGE_PROVIDERS).optional().openapi({
      description: 'Who summarizes histories and answers about them; changing it drops the model',
    }),
    summaryModel: optionalText(100),
    deepseekKey: z.string().trim().max(500).nullable().optional().openapi({
      description: "The shop's DeepSeek key. Left out keeps the current one; null removes it",
    }),
  })
  .openapi('UpdateAssistantSettings');

export const TryTranscriptionSchema = z.object({ audio: AudioFileSchema });

export const TranscribeSchema = TryTranscriptionSchema.extend({
  profile: z.enum(DICTATION_PROFILE_IDS).optional().openapi({
    description: 'The view that is dictating, so the provider hears its words in context',
  }),
});

export const DictationParamsSchema = z.object({
  profile: z.enum(SERVED_DICTATION_PROFILE_IDS).openapi({
    description: 'The view that dictates. The reception is not served here: it uses /intake-drafts',
    param: { name: 'profile', in: 'path' },
  }),
});

export const DiagnosisDictationSchema = z
  .object({
    text: z.string().trim().min(1).max(MAX_DICTATION_TEXT_LENGTH).openapi({
      description: 'What the mechanic found, already transcribed',
    }),
    orderId: z.string().min(1).openapi({
      description: 'The order being diagnosed; the server reads its context from it',
    }),
  })
  .openapi('DiagnosisDictation');

const DiagnosisSuggestionSchema = z
  .object({
    diagnosis: z.string().openapi({ description: "The text for the order's Diagnóstico field" }),
    findings: z.array(
      z.object({ description: z.string(), severity: z.enum(DIAGNOSIS_FINDING_SEVERITIES) })
    ),
    suggestedItems: z
      .array(
        z.object({
          kind: z.enum(['labor', 'part']),
          serviceTypeId: z.string().nullable(),
          partId: z.string().nullable(),
          description: z.string(),
          quantity: z.number(),
          unitPrice: z.number().openapi({ description: "The catalog's price, never the model's" }),
          reason: z.string().openapi({ description: 'Which finding it fixes' }),
        })
      )
      .openapi({ description: 'Shaped like the items of an order, ready to add' }),
  })
  .openapi('DiagnosisSuggestion');

export const DiagnosisDictationResponseSchema = z.object({
  success: z.literal(true),
  data: DiagnosisSuggestionSchema,
});

export function toDiagnosisSuggestionDto(
  suggestion: DiagnosisSuggestion
): z.infer<typeof DiagnosisSuggestionSchema> {
  return suggestion;
}

export const TryTranscriptionResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({ text: z.string() }),
});

export const TryAssistantSchema = z
  .object({ text: z.string().trim().min(1).max(MAX_INTAKE_TEXT_LENGTH) })
  .openapi('TryAssistant');

export const TryAssistantResponseSchema = z.object({
  success: z.literal(true),
  data: IntakeProposalSchema,
});

export function toAssistantSettingsDto(
  settings: AssistantSettings
): z.infer<typeof AssistantSettingsSchema> {
  return { ...settings, updatedAt: settings.updatedAt?.toISOString() ?? null };
}

export const TrySpeechSchema = z
  .object({ text: z.string().trim().min(1).max(MAX_SPEECH_TEXT_LENGTH) })
  .openapi('TrySpeech');

export const TrySpeechResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    audio: z.string().openapi({ description: 'The reading as a data: URL, ready to play' }),
  }),
});

export const AssistantUsageQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(365).default(30).openapi({
    description: 'How many days back to count; 30 by default',
  }),
});

const TokenTotalsSchema = z.object({
  input: z.number().int(),
  output: z.number().int(),
  cacheRead: z.number().int(),
});

const AssistantUsageSchema = z
  .object({
    since: z.string(),
    drafts: z.number().int(),
    opened: z.number().int(),
    withVoice: z.number().int(),
    withPhotos: z.number().int(),
    reviewed: z.number().int().openapi({
      description: 'Opened drafts already compared with their order (15 minutes after opening)',
    }),
    unchanged: z.number().int(),
    corrections: z.array(z.object({ field: z.enum(CORRECTABLE_FIELDS), count: z.number().int() })),
    medianSecondsToOrder: z.number().int().nullable(),
    byTask: z
      .array(
        z.object({
          task: z.enum(ASSISTANT_TASKS),
          provider: z.enum(LANGUAGE_PROVIDERS).nullable(),
          model: z.string(),
          runs: z.number().int(),
          tokens: TokenTotalsSchema,
        })
      )
      .openapi({ description: "Each task's calls, one entry per task and model" }),
    tokens: TokenTotalsSchema.openapi({ description: 'Every task added up' }),
  })
  .openapi('AssistantUsage');

export const AssistantUsageResponseSchema = z.object({
  success: z.literal(true),
  data: AssistantUsageSchema,
});

export function toAssistantUsageDto(usage: AssistantUsage): z.infer<typeof AssistantUsageSchema> {
  return { ...usage, since: usage.since.toISOString() };
}
