import type {
  DamageMark,
  DamageZone,
  FuelLevel,
  ServiceOrderIntakeInput,
  VehicleType,
  WarningLight,
} from '@/types/entities';

export const fuelLevels: readonly FuelLevel[] = [
  'empty',
  'quarter',
  'half',
  'three_quarters',
  'full',
];

/** As the gauge reads, short enough for a row of buttons on a phone. */
export const fuelLevelLabels: Record<FuelLevel, string> = {
  empty: 'Reserva',
  quarter: '1/4',
  half: '1/2',
  three_quarters: '3/4',
  full: 'Lleno',
};

/** Where the needle points for each level, in degrees from straight up. */
export function fuelGaugeAngle(level: FuelLevel | null): number | null {
  if (level === null) {
    return null;
  }
  return { empty: -80, quarter: -40, half: 0, three_quarters: 40, full: 80 }[level];
}

/** Front to back across every silhouette, so a mark keeps its number however it was added. */
export const damageZones: readonly DamageZone[] = [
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
];

export const damageZoneLabels: Record<DamageZone, string> = {
  front_wheel: 'Rueda delantera',
  front_bumper: 'Paragolpes delantero',
  handlebar: 'Manubrio',
  hood: 'Capot',
  windshield: 'Parabrisas',
  fuel_tank: 'Tanque',
  roof: 'Techo',
  front_left_fender: 'Guardabarros delantero izquierdo',
  front_right_fender: 'Guardabarros delantero derecho',
  front_left_door: 'Puerta delantera izquierda',
  front_right_door: 'Puerta delantera derecha',
  rear_left_door: 'Puerta trasera izquierda',
  rear_right_door: 'Puerta trasera derecha',
  seat: 'Asiento',
  left_side: 'Lateral izquierdo',
  right_side: 'Lateral derecho',
  cargo_left: 'Caja, lado izquierdo',
  cargo_right: 'Caja, lado derecho',
  cargo_top: 'Caja, arriba',
  exhaust: 'Escape',
  trunk: 'Baúl',
  rear_doors: 'Puertas traseras',
  rear_wheel: 'Rueda trasera',
  rear_bumper: 'Paragolpes trasero',
};

/** The top views the damage map draws; each vehicle type uses the closest one. */
export type DamageSilhouette = 'car' | 'van' | 'truck' | 'motorcycle';

export const damageSilhouetteOf: Record<VehicleType, DamageSilhouette> = {
  car: 'car',
  motorcycle: 'motorcycle',
  truck: 'truck',
  van: 'van',
  bus: 'truck',
  machinery: 'truck',
  other: 'car',
};

/** The zones each silhouette offers; a mark on another one (the type changed) still shows. */
export const silhouetteZones: Record<DamageSilhouette, readonly DamageZone[]> = {
  car: [
    'front_bumper',
    'hood',
    'windshield',
    'roof',
    'front_left_fender',
    'front_right_fender',
    'front_left_door',
    'front_right_door',
    'rear_left_door',
    'rear_right_door',
    'trunk',
    'rear_bumper',
  ],
  van: [
    'front_bumper',
    'hood',
    'windshield',
    'roof',
    'front_left_fender',
    'front_right_fender',
    'front_left_door',
    'front_right_door',
    'rear_left_door',
    'rear_right_door',
    'rear_doors',
    'rear_bumper',
  ],
  truck: [
    'front_bumper',
    'windshield',
    'roof',
    'front_left_fender',
    'front_right_fender',
    'front_left_door',
    'front_right_door',
    'cargo_left',
    'cargo_right',
    'cargo_top',
    'rear_doors',
    'rear_bumper',
  ],
  motorcycle: [
    'front_wheel',
    'handlebar',
    'fuel_tank',
    'seat',
    'left_side',
    'right_side',
    'exhaust',
    'rear_wheel',
  ],
};

export const MAX_DAMAGE_NOTE_LENGTH = 200;

/** One mark per zone, in the order of the zone list, with notes trimmed and cut at the limit. */
function normalizeDamageMarks(marks: readonly DamageMark[]): DamageMark[] {
  return damageZones.flatMap((zone) => {
    const mark = marks.find((candidate) => candidate.zone === zone);
    return mark ? [{ zone, note: mark.note.trim().slice(0, MAX_DAMAGE_NOTE_LENGTH) }] : [];
  });
}

/** Marks a zone with no note yet, or unmarks it when it already was. */
export function toggleDamageZone(marks: readonly DamageMark[], zone: DamageZone): DamageMark[] {
  if (marks.some((mark) => mark.zone === zone)) {
    return marks.filter((mark) => mark.zone !== zone);
  }
  return normalizeDamageMarks([...marks, { zone, note: '' }]);
}

/** Writes what was seen on a marked zone while typing, so spaces are kept; a long note is cut. */
export function setDamageNote(
  marks: readonly DamageMark[],
  zone: DamageZone,
  note: string
): DamageMark[] {
  return marks.map((mark) =>
    mark.zone === zone ? { zone, note: note.slice(0, MAX_DAMAGE_NOTE_LENGTH) } : mark
  );
}

/** The number a mark wears on the car (1 for the first from the front); null if not marked. */
export function getDamageNumber(marks: readonly DamageMark[], zone: DamageZone): number | null {
  const index = marks.findIndex((mark) => mark.zone === zone);
  return index === -1 ? null : index + 1;
}

export const warningLights: readonly WarningLight[] = [
  'check_engine',
  'oil',
  'battery',
  'brakes',
  'abs',
  'airbag',
  'temperature',
  'tire_pressure',
];

export const warningLightLabels: Record<WarningLight, string> = {
  check_engine: 'Motor',
  oil: 'Aceite',
  battery: 'Batería',
  brakes: 'Frenos',
  abs: 'ABS',
  airbag: 'Airbag',
  temperature: 'Temperatura',
  tire_pressure: 'Presión de cubiertas',
};

/**
 * How serious each light is, as the dashboard paints it: red means the vehicle should not be
 * driven like that, amber means it needs a look.
 */
export const warningLightSeverity: Record<WarningLight, 'danger' | 'warning'> = {
  check_engine: 'warning',
  oil: 'danger',
  battery: 'danger',
  brakes: 'danger',
  abs: 'warning',
  airbag: 'danger',
  temperature: 'danger',
  tire_pressure: 'warning',
};

/** The reception fields as inputs hold them: plain strings keep every input controlled. */
export interface IntakeFormData {
  fuelLevel: FuelLevel | null;
  priorDamage: string;
  damageZones: DamageMark[];
  belongings: string;
  warningLights: WarningLight[];
  observations: string;
}

export const EMPTY_INTAKE_FORM: IntakeFormData = {
  fuelLevel: null,
  priorDamage: '',
  damageZones: [],
  belongings: '',
  warningLights: [],
  observations: '',
};

export function toIntakeFormData(intake: ServiceOrderIntakeInput | null): IntakeFormData {
  if (!intake) {
    return EMPTY_INTAKE_FORM;
  }
  return {
    fuelLevel: intake.fuelLevel,
    priorDamage: intake.priorDamage ?? '',
    damageZones: intake.damageZones ?? [],
    belongings: intake.belongings ?? '',
    warningLights: intake.warningLights,
    observations: intake.observations ?? '',
  };
}

export function toIntakeInput(form: IntakeFormData): ServiceOrderIntakeInput {
  return {
    fuelLevel: form.fuelLevel,
    priorDamage: form.priorDamage.trim() || null,
    damageZones: normalizeDamageMarks(form.damageZones),
    belongings: form.belongings.trim() || null,
    warningLights: warningLights.filter((light) => form.warningLights.includes(light)),
    observations: form.observations.trim() || null,
  };
}

/** Nothing written down: opening an order then skips the reception record. */
export function isIntakeFormEmpty(form: IntakeFormData): boolean {
  const input = toIntakeInput(form);
  return (
    input.fuelLevel === null &&
    input.priorDamage === null &&
    input.damageZones?.length === 0 &&
    input.belongings === null &&
    input.warningLights.length === 0 &&
    input.observations === null
  );
}

export function isSameIntake(a: IntakeFormData, b: IntakeFormData): boolean {
  return JSON.stringify(toIntakeInput(a)) === JSON.stringify(toIntakeInput(b));
}
