import { describe, expect, it } from 'vitest';

import {
  appendDictation,
  describeInferredFields,
  describeVehicleHint,
  MAX_INTAKE_TEXT_LENGTH,
  shouldCloseLiveSegment,
} from './assistant';

describe('describeInferredFields', () => {
  it('names what to double-check in one phrase', () => {
    expect(describeInferredFields([])).toBeNull();
    expect(describeInferredFields(['odometer'])).toBe('kilometraje');
    expect(describeInferredFields(['odometer', 'fuelLevel', 'warningLights'])).toBe(
      'kilometraje, combustible y testigos'
    );
  });
});

describe('describeVehicleHint', () => {
  it('says what it read about a vehicle the shop does not have', () => {
    expect(describeVehicleHint(null)).toBeNull();
    expect(
      describeVehicleHint({
        plate: 'AB123CD',
        make: 'Toyota',
        model: 'Hilux',
        year: 2019,
        type: null,
      })
    ).toBe('Toyota Hilux 2019, patente AB123CD');
    expect(
      describeVehicleHint({ plate: null, make: null, model: null, year: null, type: 'car' })
    ).toBeNull();
  });
});

describe('appendDictation', () => {
  it('adds each phrase after what is written, with one space', () => {
    expect(appendDictation('', ' Hilux de Ana ')).toBe('Hilux de Ana');
    expect(appendDictation('Hilux de Ana  ', 'cambio de aceite')).toBe(
      'Hilux de Ana cambio de aceite'
    );
    expect(appendDictation('Hilux', '  ')).toBe('Hilux');
  });

  it('stops at what the API takes', () => {
    const long = 'a'.repeat(MAX_INTAKE_TEXT_LENGTH);

    expect(appendDictation(long, 'más')).toHaveLength(MAX_INTAKE_TEXT_LENGTH);
  });
});

describe('shouldCloseLiveSegment', () => {
  it('waits for a pause after a few seconds', () => {
    expect(shouldCloseLiveSegment(3_000, 2_000)).toBe(false);
    expect(shouldCloseLiveSegment(8_000, 300)).toBe(false);
    expect(shouldCloseLiveSegment(8_000, 900)).toBe(true);
  });

  it('closes a long piece without a pause', () => {
    expect(shouldCloseLiveSegment(30_000, 0)).toBe(true);
  });
});
