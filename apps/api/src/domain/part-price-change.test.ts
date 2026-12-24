import { describe, expect, it } from 'vitest';

import type { Part } from './catalog.js';
import { changePrice, isValidPercent, listBrands, planPriceChange } from './part-price-change.js';

const part = (id: string, unitPrice: number, brand: string | null = null): Part => ({
  id,
  sku: null,
  name: `Repuesto ${id}`,
  brand,
  unitPrice,
  createdAt: new Date(0),
  updatedAt: new Date(0),
});

describe('changePrice', () => {
  it.each([
    [47_350, 7, 50_700],
    [1_200, 7, 1_300],
    [47_350, -7, 44_000],
    // Exactly half way: 1.050 goes up.
    [1_000, 5, 1_100],
    [9_999_999_900, -0.01, 9_998_999_900],
  ])('takes %d Gs by %d %% to the nearest hundred, %d', (price, percent, expected) => {
    expect(changePrice(price, percent, 'PYG')).toBe(expected);
  });

  it('keeps cents in currencies that have them and whole units in those that do not', () => {
    expect(changePrice(1.005 * 1000, 10, 'USD')).toBe(1105.5);
    expect(changePrice(33.33, 7.5, 'ARS')).toBe(35.83);
    expect(changePrice(8_555, 7, 'CLP')).toBe(9_154);
  });

  it('leaves a part without price at 0', () => {
    expect(changePrice(0, 50, 'PYG')).toBe(0);
    expect(changePrice(0, -50, 'USD')).toBe(0);
  });

  it('never rounds a price against the percentage nor down to 0', () => {
    expect(changePrice(1_240, 0.5, 'PYG')).toBe(1_240);
    expect(changePrice(1_260, -0.5, 'PYG')).toBe(1_260);
    expect(changePrice(40, 5, 'PYG')).toBe(100);
    expect(changePrice(80, -50, 'PYG')).toBe(80);
    expect(changePrice(1_000, -99, 'PYG')).toBe(100);
  });
});

it('accepts percentages above -100 and up to 1000, with two decimals', () => {
  for (const percent of [7, -5, 0.01, 7.35, 1.1, -99.99, 1000]) {
    expect(isValidPercent(percent), String(percent)).toBe(true);
  }
  for (const percent of [0, -100, -150, 1000.01, 7.355, NaN, Infinity]) {
    expect(isValidPercent(percent), String(percent)).toBe(false);
  }
});

describe('planPriceChange', () => {
  const parts = [
    part('a', 10_000, 'Mann'),
    part('b', 0, 'MANN'),
    part('c', 20_000),
    part('d', 100),
  ];

  it('counts what changes, what has no price and what rounding leaves the same', () => {
    const { preview } = planPriceChange(parts, { percent: 10, brand: null }, 'PYG');

    expect(preview).toMatchObject({ total: 4, changed: 2, unpriced: 1 });
    expect(preview.examples.map(({ before, after }) => [before, after])).toEqual([
      [10_000, 11_000],
      [20_000, 22_000],
    ]);
  });

  it('narrows to a brand however it is cased, and shows five examples at most', () => {
    const many = Array.from({ length: 8 }, (_, index) => part(String(index), 1_000, 'Ngk'));
    const { preview, changes } = planPriceChange(
      [...parts, ...many],
      { percent: 10, brand: ' NGK' },
      'PYG'
    );

    expect(changes).toHaveLength(8);
    expect(preview.examples).toHaveLength(5);
  });

  it('gives another token once the prices moved', () => {
    const request = { percent: 10, brand: null };
    const before = planPriceChange(parts, request, 'PYG').preview.previewToken;
    const reordered = planPriceChange([...parts].reverse(), request, 'PYG').preview.previewToken;
    const after = planPriceChange([part('a', 11_000), ...parts.slice(1)], request, 'PYG');

    expect(reordered).toBe(before);
    expect(after.preview.previewToken).not.toBe(before);
  });
});

it('lists each brand once, by name', () => {
  expect(
    listBrands([part('a', 1, 'NGK'), part('b', 1, 'Mann'), part('c', 1, 'MANN'), part('d', 1)])
  ).toEqual(['Mann', 'NGK']);
});
