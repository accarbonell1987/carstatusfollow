import { describe, expect, it } from 'vitest';

import { toRoleValue, toStaffRole } from './team.types';

describe('team role values', () => {
  it('round-trips each role and none', () => {
    expect(toStaffRole(toRoleValue('owner'))).toBe('owner');
    expect(toStaffRole(toRoleValue('front_desk'))).toBe('front_desk');
    expect(toStaffRole(toRoleValue(null))).toBeNull();
  });

  it('reads an unknown value as no role', () => {
    expect(toStaffRole('mechanic')).toBeNull();
  });
});
