import type {
  FuelLevel,
  ServiceOrderIntake,
  ServiceOrderIntakeInput,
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

/** The reception fields as inputs hold them: plain strings keep every input controlled. */
export interface IntakeFormData {
  fuelLevel: FuelLevel | null;
  priorDamage: string;
  belongings: string;
  warningLights: WarningLight[];
  observations: string;
}

export const EMPTY_INTAKE_FORM: IntakeFormData = {
  fuelLevel: null,
  priorDamage: '',
  belongings: '',
  warningLights: [],
  observations: '',
};

export function toIntakeFormData(intake: ServiceOrderIntake | null): IntakeFormData {
  if (!intake) {
    return EMPTY_INTAKE_FORM;
  }
  return {
    fuelLevel: intake.fuelLevel,
    priorDamage: intake.priorDamage ?? '',
    belongings: intake.belongings ?? '',
    warningLights: intake.warningLights,
    observations: intake.observations ?? '',
  };
}

export function toIntakeInput(form: IntakeFormData): ServiceOrderIntakeInput {
  return {
    fuelLevel: form.fuelLevel,
    priorDamage: form.priorDamage.trim() || null,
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
    input.belongings === null &&
    input.warningLights.length === 0 &&
    input.observations === null
  );
}

export function isSameIntake(a: IntakeFormData, b: IntakeFormData): boolean {
  return JSON.stringify(toIntakeInput(a)) === JSON.stringify(toIntakeInput(b));
}
