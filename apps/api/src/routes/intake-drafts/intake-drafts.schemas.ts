import { z } from '@hono/zod-openapi';

import {
  INFERABLE_FIELDS,
  MAX_INTAKE_TEXT_LENGTH,
  type IntakeDraft,
  type IntakeProposal,
} from '../../domain/intake-draft.js';
import { FUEL_LEVELS, WARNING_LIGHTS, type FuelLevel } from '../../domain/service-order-intake.js';
import { VEHICLE_TYPES } from '../../domain/vehicle.js';
import { PhotoFileSchema } from '../../lib/photo-schemas.js';

export const AudioFileSchema = z
  .instanceof(File)
  .openapi({ type: 'string', format: 'binary', description: 'WebM, Ogg, MP4/M4A, MP3 or WAV' });

/** Multipart, so the photos travel with the text. */
export const CreateIntakeDraftSchema = z.object({
  text: z.string().max(MAX_INTAKE_TEXT_LENGTH).optional().openapi({
    description: 'What the customer asks for and what the front desk saw, as written or dictated',
  }),
  vehicleId: z.string().min(1).optional().openapi({
    description: 'The vehicle, when the person already picked it',
  }),
  photos: z
    .union([PhotoFileSchema, z.array(PhotoFileSchema)])
    .optional()
    .openapi({ description: 'Up to 10 photos: dashboard, body, plate' }),
  audio: AudioFileSchema.optional().openapi({
    description: "A voice note of up to 3 minutes, transcribed by the shop's provider",
  }),
});

export const IntakeProposalSchema = z
  .object({
    vehicle: z
      .object({
        id: z.string(),
        make: z.string(),
        model: z.string(),
        plate: z.string().nullable(),
      })
      .nullable(),
    vehicleHint: z
      .object({
        plate: z.string().nullable(),
        make: z.string().nullable(),
        model: z.string().nullable(),
        year: z.number().int().nullable(),
        type: z.enum(VEHICLE_TYPES).nullable(),
      })
      .nullable(),
    odometer: z.number().int().nullable(),
    complaint: z.string().nullable(),
    notes: z.string().nullable(),
    intake: z.object({
      fuelLevel: z.enum(FUEL_LEVELS as [FuelLevel, ...FuelLevel[]]).nullable(),
      priorDamage: z.string().nullable(),
      belongings: z.string().nullable(),
      warningLights: z.array(z.enum(WARNING_LIGHTS)),
      observations: z.string().nullable(),
    }),
    items: z.array(
      z.object({
        kind: z.enum(['labor', 'part']),
        serviceTypeId: z.string().nullable(),
        partId: z.string().nullable(),
        description: z.string(),
        quantity: z.number(),
        unitPrice: z.number().nullable().openapi({
          description: "The catalog's price; null for something new the shop prices",
        }),
      })
    ),
    repairTemplate: z.object({ id: z.string(), name: z.string() }).nullable(),
    questions: z.array(z.string()),
    inferredFields: z.array(z.enum(INFERABLE_FIELDS)),
  })
  .openapi('IntakeProposal');

export const IntakeDraftSchema = z
  .object({
    id: z.string(),
    text: z.string(),
    transcript: z.string().nullable().openapi({ description: 'What the voice note said' }),
    photoCount: z.number().int(),
    proposal: IntakeProposalSchema,
    createdAt: z.string().datetime(),
  })
  .openapi('IntakeDraft');

export const IntakeDraftResponseSchema = z.object({
  success: z.literal(true),
  data: IntakeDraftSchema,
});

export function toIntakeProposalDto(
  proposal: IntakeProposal
): z.infer<typeof IntakeProposalSchema> {
  return proposal;
}

export function toIntakeDraftDto(draft: IntakeDraft): z.infer<typeof IntakeDraftSchema> {
  return {
    id: draft.id,
    text: draft.text,
    transcript: draft.transcript,
    photoCount: draft.photoCount,
    proposal: toIntakeProposalDto(draft.proposal),
    createdAt: draft.createdAt.toISOString(),
  };
}
