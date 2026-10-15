import { describe, expect, it } from 'vitest';

import { parseOdometer, parseQuantity, toItemCreate } from './service-orders.types';

describe('parseOdometer', () => {
  it('reads thousands separators and blanks', () => {
    expect(parseOdometer('45.200')).toBe(45200);
    expect(parseOdometer(' ')).toBeNull();
    expect(parseOdometer('45,2')).toBeUndefined();
  });
});

describe('parseQuantity', () => {
  it('accepts positive decimals with a comma', () => {
    expect(parseQuantity('1,5')).toBe(1.5);
    expect(parseQuantity('0')).toBeNull();
    expect(parseQuantity('dos')).toBeNull();
  });
});

describe('toItemCreate', () => {
  it('sends the catalog entry under the reference that matches the kind', () => {
    const item = toItemCreate({
      kind: 'part',
      catalogEntry: { id: 'part-1', label: 'Filtro' },
      description: 'Filtro',
      quantity: '2',
      unitPrice: '8.500',
    });

    expect(item).toEqual({
      kind: 'part',
      serviceTypeId: null,
      partId: 'part-1',
      description: 'Filtro',
      quantity: 2,
      unitPrice: 8500,
    });
  });
});
