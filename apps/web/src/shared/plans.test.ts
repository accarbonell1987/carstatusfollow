import { describe, expect, it } from 'vitest';

import { allowanceStateOf } from './plans';

describe('allowanceStateOf', () => {
  const allowance = (used: number, limit: number | null) => ({
    used,
    limit,
    resetsOn: '2026-11-01',
  });

  it('warns from 80 % of the cap and stops at the cap', () => {
    expect(allowanceStateOf(allowance(79, 100))).toBe('ok');
    expect(allowanceStateOf(allowance(80, 100))).toBe('running_out');
    expect(allowanceStateOf(allowance(99, 100))).toBe('running_out');
    expect(allowanceStateOf(allowance(100, 100))).toBe('spent');
  });

  it('never warns a plan without a cap', () => {
    expect(allowanceStateOf(allowance(5000, null))).toBe('ok');
  });
});
