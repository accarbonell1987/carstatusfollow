import { describe, expect, it } from 'vitest';

import { describeInferredFields, describeVehicleHint } from './assistant';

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
