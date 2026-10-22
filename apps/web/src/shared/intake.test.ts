import { describe, expect, it } from 'vitest';

import {
  EMPTY_INTAKE_FORM,
  isIntakeFormEmpty,
  isSameIntake,
  toIntakeFormData,
  toIntakeInput,
} from './intake';

describe('intake form', () => {
  it('sends blanks as null and lights in the order of the list', () => {
    expect(
      toIntakeInput({
        fuelLevel: 'half',
        priorDamage: '  Raspón atrás ',
        belongings: '   ',
        warningLights: ['oil', 'check_engine'],
        observations: '',
      })
    ).toEqual({
      fuelLevel: 'half',
      priorDamage: 'Raspón atrás',
      belongings: null,
      warningLights: ['check_engine', 'oil'],
      observations: null,
    });
  });

  it('counts a form with only spaces as empty', () => {
    expect(isIntakeFormEmpty({ ...EMPTY_INTAKE_FORM, belongings: '  ' })).toBe(true);
    expect(isIntakeFormEmpty({ ...EMPTY_INTAKE_FORM, fuelLevel: 'full' })).toBe(false);
  });

  it('starts empty without a record and compares what would be saved', () => {
    expect(toIntakeFormData(null)).toEqual(EMPTY_INTAKE_FORM);
    expect(
      isSameIntake(
        { ...EMPTY_INTAKE_FORM, warningLights: ['abs', 'oil'] },
        { ...EMPTY_INTAKE_FORM, warningLights: ['oil', 'abs'], observations: ' ' }
      )
    ).toBe(true);
  });
});
