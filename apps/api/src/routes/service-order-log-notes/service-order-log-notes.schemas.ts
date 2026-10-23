import { z } from '@hono/zod-openapi';

import {
  MAX_LOG_NOTE_LENGTH,
  type ServiceOrderLogNote,
} from '../../domain/service-order-log-note.js';
import { IdParamSchema } from '../../lib/shared-schemas.js';

export const LogNoteParamsSchema = IdParamSchema.extend({
  noteId: z
    .string()
    .min(1)
    .openapi({ param: { name: 'noteId', in: 'path' } }),
});

export const LogNoteInputSchema = z
  .object({ text: z.string().trim().min(1).max(MAX_LOG_NOTE_LENGTH) })
  .openapi('ServiceOrderLogNoteInput');

export const ServiceOrderLogNoteSchema = z
  .object({
    id: z.string(),
    author: z.object({ id: z.string(), name: z.string() }).nullable(),
    text: z.string(),
    createdAt: z.string().datetime(),
    editedAt: z.string().datetime().nullable(),
  })
  .openapi('ServiceOrderLogNote');

export const LogNoteResponseSchema = z
  .object({ success: z.literal(true), data: ServiceOrderLogNoteSchema })
  .openapi('ServiceOrderLogNoteResponse');

export const LogNoteListResponseSchema = z
  .object({ success: z.literal(true), data: z.array(ServiceOrderLogNoteSchema) })
  .openapi('ServiceOrderLogNoteListResponse');

export function toLogNoteDto(note: ServiceOrderLogNote): z.infer<typeof ServiceOrderLogNoteSchema> {
  return {
    ...note,
    createdAt: note.createdAt.toISOString(),
    editedAt: note.editedAt?.toISOString() ?? null,
  };
}
