import { describe, expect, it } from 'vitest';

import { splitOrderCosts } from './order-costs';

const item = (kind: 'labor' | 'part', lineTotal: number) => ({ kind, lineTotal });

describe('splitOrderCosts', () => {
  it('adds labor and parts apart and gives each its share of the whole', () => {
    expect(splitOrderCosts([item('labor', 300), item('part', 100), item('labor', 100)])).toEqual({
      labor: 400,
      parts: 100,
      laborShare: 0.8,
      partsShare: 0.2,
    });
  });

  it('has no shares for an order without items, instead of dividing by zero', () => {
    expect(splitOrderCosts([])).toEqual({ labor: 0, parts: 0, laborShare: 0, partsShare: 0 });
  });

  it('gives the whole bar to the only kind present', () => {
    expect(splitOrderCosts([item('part', 50)])).toMatchObject({ laborShare: 0, partsShare: 1 });
  });
});
