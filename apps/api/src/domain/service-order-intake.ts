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

/** The zones of the car top view where a damage the vehicle already had can be marked. */
export const DAMAGE_ZONES = [
  'front_wheel',
  'front_bumper',
  'handlebar',
  'hood',
  'windshield',
  'fuel_tank',
  'roof',
  'front_left_fender',
  'front_right_fender',
  'front_left_door',
  'front_right_door',
  'rear_left_door',
  'rear_right_door',
  'seat',
  'left_side',
  'right_side',
  'cargo_left',
  'cargo_right',
  'cargo_top',
  'exhaust',
  'trunk',
  'rear_doors',
  'rear_wheel',
  'rear_bumper',
] as const;

export type DamageZone = (typeof DAMAGE_ZONES)[number];

export const MAX_DAMAGE_NOTE_LENGTH = 200;

/** A damage the vehicle already had, marked on one zone, with what the advisor saw there. */
export interface DamageMark {
  zone: DamageZone;
  note: string;
}

/** Typed by a person, or filled in by the reception agent from a dictation. */
export type IntakeSource = 'manual' | 'ai';

/** What the shop wrote down when the vehicle came in. */
export interface IntakeDetails {
  fuelLevel: FuelLevel | null;
  priorDamage: string | null;
  /** The same damage, marked by zone: structured, where `priorDamage` is free text. */
  damageZones: DamageMark[];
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

/**
 * Marks in the order of the zone list, one per zone (the first wins), with trimmed notes cut at
 * the limit. Anything that is not a mark of a known zone is dropped: this also reads the stored
 * JSON, which no type guards.
 */
export function normalizeDamageZones(value: unknown): DamageMark[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const byZone = new Map<DamageZone, DamageMark>();
  for (const entry of value as unknown[]) {
    if (typeof entry !== 'object' || entry === null) {
      continue;
    }
    const { zone, note } = entry as { zone?: unknown; note?: unknown };
    const known = DAMAGE_ZONES.find((candidate) => candidate === zone);
    if (known && !byZone.has(known)) {
      byZone.set(known, {
        zone: known,
        note: typeof note === 'string' ? note.trim().slice(0, MAX_DAMAGE_NOTE_LENGTH) : '',
      });
    }
  }
  return DAMAGE_ZONES.flatMap((zone) => byZone.get(zone) ?? []);
}
