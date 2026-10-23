import { describe, expect, it } from 'vitest';

import {
  EMPTY_INTAKE_FORM,
  fuelGaugeAngle,
  getDamageNumber,
  setDamageNote,
  toggleDamageZone,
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
        damageZones: [],
        belongings: '   ',
        warningLights: ['oil', 'check_engine'],
        observations: '',
      })
    ).toEqual({
      fuelLevel: 'half',
      priorDamage: 'Raspón atrás',
      damageZones: [],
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

describe('damage zones', () => {
  it('marks a zone with an empty note and unmarks it on the second toggle', () => {
    const marked = toggleDamageZone([], 'hood');
    expect(marked).toEqual([{ zone: 'hood', note: '' }]);
    expect(toggleDamageZone(marked, 'hood')).toEqual([]);
  });

  it('keeps the marks in the order of the zone list, so the numbers do not jump around', () => {
    const marks = toggleDamageZone(toggleDamageZone([], 'trunk'), 'front_bumper');
    expect(marks.map((mark) => mark.zone)).toEqual(['front_bumper', 'trunk']);
    expect(getDamageNumber(marks, 'front_bumper')).toBe(1);
    expect(getDamageNumber(marks, 'trunk')).toBe(2);
    expect(getDamageNumber(marks, 'roof')).toBeNull();
  });

  it('writes the note of a marked zone, cut at 200 characters', () => {
    const marks = toggleDamageZone([], 'roof');
    expect(setDamageNote(marks, 'roof', 'Abolladura')).toEqual([
      { zone: 'roof', note: 'Abolladura' },
    ]);
    expect(setDamageNote(marks, 'roof', 'x'.repeat(250))[0]?.note).toHaveLength(200);
    expect(setDamageNote(marks, 'hood', 'nada')).toEqual(marks);
  });

  it('sends one trimmed mark per zone in the order of the list', () => {
    const input = toIntakeInput({
      ...EMPTY_INTAKE_FORM,
      damageZones: [
        { zone: 'trunk', note: '  Raspón ' },
        { zone: 'hood', note: '' },
        { zone: 'trunk', note: 'repetida' },
      ],
    });
    expect(input.damageZones).toEqual([
      { zone: 'hood', note: '' },
      { zone: 'trunk', note: 'Raspón' },
    ]);
  });

  it('counts a marked zone as something written down', () => {
    const form = { ...EMPTY_INTAKE_FORM, damageZones: [{ zone: 'hood' as const, note: '' }] };
    expect(isIntakeFormEmpty(form)).toBe(false);
    expect(isSameIntake(form, EMPTY_INTAKE_FORM)).toBe(false);
  });
});

describe('fuelGaugeAngle', () => {
  it('turns the needle from empty to full', () => {
    expect(
      (['empty', 'quarter', 'half', 'three_quarters', 'full'] as const).map(fuelGaugeAngle)
    ).toEqual([-80, -40, 0, 40, 80]);
  });

  it('has no needle without a reading', () => {
    expect(fuelGaugeAngle(null)).toBeNull();
  });
});
