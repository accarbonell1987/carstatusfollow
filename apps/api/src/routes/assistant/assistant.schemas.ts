import { z } from '@hono/zod-openapi';

import {
  MAX_ASSISTANT_INSTRUCTIONS_LENGTH,
  MAX_ASSISTANT_VOCABULARY_LENGTH,
  type AssistantSettings,
} from '../../domain/assistant.js';
import { MAX_INTAKE_TEXT_LENGTH } from '../../domain/intake-draft.js';
import { optionalText } from '../../lib/shared-schemas.js';
import { IntakeProposalSchema } from '../intake-drafts/intake-drafts.schemas.js';

/** The key itself is never returned: only whether there is one and how it ends. */
export const AssistantSettingsSchema = z
  .object({
    isConfigured: z.boolean(),
    keyHint: z.string().nullable(),
    instructions: z.string().nullable(),
    vocabulary: z.string().nullable(),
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
  })
  .openapi('UpdateAssistantSettings');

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
