import { z } from '@hono/zod-openapi';

import {
  DAMAGE_ZONES,
  FUEL_LEVELS,
  MAX_DAMAGE_NOTE_LENGTH,
  WARNING_LIGHTS,
  type FuelLevel,
  type ServiceOrderIntake,
} from '../../domain/service-order-intake.js';
import { optionalText } from '../../lib/shared-schemas.js';

const FuelLevelSchema = z.enum(FUEL_LEVELS as [FuelLevel, ...FuelLevel[]]);
const WarningLightSchema = z.enum(WARNING_LIGHTS);

const DamageMarkSchema = z
  .object({
    zone: z.enum(DAMAGE_ZONES),
    note: z.string().trim().max(MAX_DAMAGE_NOTE_LENGTH).default(''),
  })
  .openapi('DamageMark');

const DamageZonesInputSchema = z
  .array(DamageMarkSchema)
  .max(DAMAGE_ZONES.length)
  .refine((marks) => new Set(marks.map((mark) => mark.zone)).size === marks.length, {
    message: 'A zone can be marked once',
  });

/** What a person writes at the counter. Omitted fields are cleared: it replaces the record. */
export const IntakeInputSchema = z
  .object({
    fuelLevel: FuelLevelSchema.nullable().optional(),
    priorDamage: optionalText(2000),
    damageZones: DamageZonesInputSchema.optional(),
    belongings: optionalText(1000),
    warningLights: z.array(WarningLightSchema).max(WARNING_LIGHTS.length).optional(),
    observations: optionalText(2000),
  })
  .openapi('ServiceOrderIntakeInput');

export const ServiceOrderIntakeSchema = z
  .object({
    fuelLevel: FuelLevelSchema.nullable(),
    priorDamage: z.string().nullable(),
    damageZones: z.array(DamageMarkSchema),
    belongings: z.string().nullable(),
    warningLights: z.array(WarningLightSchema),
    observations: z.string().nullable(),
    transcript: z.string().nullable(),
    source: z.enum(['manual', 'ai']),
    updatedBy: z.object({ id: z.string(), name: z.string() }).nullable(),
    updatedAt: z.string().datetime(),
  })
  .openapi('ServiceOrderIntake');

export const IntakeResponseSchema = z
  .object({ success: z.literal(true), data: ServiceOrderIntakeSchema.nullable() })
  .openapi('ServiceOrderIntakeResponse');

export function toIntakeDto(
  intake: ServiceOrderIntake | null
): z.infer<typeof ServiceOrderIntakeSchema> | null {
  return intake ? { ...intake, updatedAt: intake.updatedAt.toISOString() } : null;
}

export const VoiceNoteResponseSchema = z
  .object({
    success: z.literal(true),
    data: z
      .object({
        url: z.string().openapi({ description: 'Signed link, valid for a short while' }),
        contentType: z.string(),
      })
      .nullable(),
  })
  .openapi('VoiceNoteResponse');
