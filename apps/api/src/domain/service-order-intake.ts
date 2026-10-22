/** How much fuel the vehicle came in with, as the gauge shows it. */
export type FuelLevel = 'empty' | 'quarter' | 'half' | 'three_quarters' | 'full';

export const FUEL_LEVELS: readonly FuelLevel[] = [
  'empty',
  'quarter',
  'half',
  'three_quarters',
  'full',
];

/** The dashboard lights a front desk checks when the vehicle comes in. */
export const WARNING_LIGHTS = [
  'check_engine',
  'oil',
  'battery',
  'brakes',
  'abs',
  'airbag',
  'temperature',
  'tire_pressure',
] as const;

export type WarningLight = (typeof WARNING_LIGHTS)[number];

/** Typed by a person, or filled in by the reception agent from a dictation. */
export type IntakeSource = 'manual' | 'ai';

/** What the shop wrote down when the vehicle came in. */
export interface IntakeDetails {
  fuelLevel: FuelLevel | null;
  priorDamage: string | null;
  belongings: string | null;
  warningLights: WarningLight[];
  observations: string | null;
  transcript: string | null;
  source: IntakeSource;
}

export interface ServiceOrderIntake extends IntakeDetails {
  updatedBy: { id: string; name: string } | null;
  updatedAt: Date;
}

/** Lights in the order of the list, once each; anything else is dropped. */
export function normalizeWarningLights(lights: readonly string[]): WarningLight[] {
  return WARNING_LIGHTS.filter((light) => lights.includes(light));
}
