import { z } from 'zod';

import {
  DAMAGE_ZONES,
  FUEL_LEVELS,
  MAX_DAMAGE_NOTE_LENGTH,
  WARNING_LIGHTS,
  type FuelLevel,
} from '../service-order-intake.js';

/** The order's own limit for its free texts. */
const MAX_FORM_TEXT_LENGTH = 2000;
const MAX_FORM_ODOMETER = 99_999_999;

/**
 * What the front desk already typed in the reception form, with the names and shapes the draft
 * answer uses for the same data, so the model maps it field by field. Every field is optional:
 * the person may have typed nothing.
 */
export const IntakeFormStateSchema = z.object({
  complaint: z.string().max(MAX_FORM_TEXT_LENGTH).optional(),
  odometer: z.number().int().min(0).max(MAX_FORM_ODOMETER).optional(),
  intake: z
    .object({
      fuelLevel: z.enum(FUEL_LEVELS as [FuelLevel, ...FuelLevel[]]).optional(),
      warningLights: z.array(z.enum(WARNING_LIGHTS)).max(WARNING_LIGHTS.length).optional(),
      damageZones: z
        .array(
          z.object({
            zone: z.enum(DAMAGE_ZONES),
            note: z.string().max(MAX_DAMAGE_NOTE_LENGTH),
          })
        )
        .max(DAMAGE_ZONES.length)
        .optional(),
      priorDamage: z.string().max(MAX_FORM_TEXT_LENGTH).optional(),
      belongings: z.string().max(MAX_FORM_TEXT_LENGTH).optional(),
      observations: z.string().max(MAX_FORM_TEXT_LENGTH).optional(),
    })
    .optional(),
});

export type IntakeFormState = z.infer<typeof IntakeFormStateSchema>;

const text = (value: string | undefined) => (value?.trim() ? value.trim() : undefined);
const list = <T>(values: readonly T[] | undefined) => (values?.length ? [...values] : undefined);

/** Drops what is empty, so the block shows only what the person actually filled. */
function filled<T extends Record<string, unknown>>(fields: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(fields).filter(([, value]) => value !== undefined)
  ) as Partial<T>;
}

/**
 * The block of the user message that tells the model what is already in the form, or null when
 * the person typed nothing. It rides in the message, not in the system prompt, so the cached
 * system blocks do not change from one reception to the next.
 */
export function renderFormState(state: IntakeFormState | null | undefined): string | null {
  if (!state) {
    return null;
  }
  const intake = filled({
    fuelLevel: state.intake?.fuelLevel,
    warningLights: list(state.intake?.warningLights),
    damageZones: list(state.intake?.damageZones),
    priorDamage: text(state.intake?.priorDamage),
    belongings: text(state.intake?.belongings),
    observations: text(state.intake?.observations),
  });
  const typed = filled({
    complaint: text(state.complaint),
    odometer: state.odometer,
    intake: Object.keys(intake).length > 0 ? intake : undefined,
  });
  if (Object.keys(typed).length === 0) {
    return null;
  }
  // A typed "</form_state>" must not close the block early.
  const json = JSON.stringify(typed, null, 2).replaceAll('<', '\\u003c');
  return `<form_state>\n${json}\n</form_state>`;
}

export const MAX_INTAKE_ANSWERS = 20;
export const MAX_ANSWER_QUESTION_LENGTH = 300;
export const MAX_ANSWER_LENGTH = 1000;

/** What the front desk answered to the questions a previous draft asked: 1..20 pairs, no blanks. */
export const IntakeAnswersSchema = z
  .array(
    z.object({
      question: z.string().trim().min(1).max(MAX_ANSWER_QUESTION_LENGTH),
      answer: z.string().trim().min(1).max(MAX_ANSWER_LENGTH),
    })
  )
  .min(1)
  .max(MAX_INTAKE_ANSWERS);

export type IntakeAnswers = z.infer<typeof IntakeAnswersSchema>;

/**
 * The block of the user message with the front desk's answers to the assistant's questions, or
 * null when there are none. Escaped like the form state so an answer cannot close the block.
 */
export function renderAnswers(answers: IntakeAnswers | null | undefined): string | null {
  if (!answers?.length) {
    return null;
  }
  const json = JSON.stringify(answers, null, 2).replaceAll('<', '\\u003c');
  return `<answers>\n${json}\n</answers>`;
}
