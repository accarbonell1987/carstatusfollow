import { describe, expect, it } from 'vitest';

import { toTeamMember, withCarStatusRole } from './team.js';

const role = (id: string, productId: string, key = id) => ({ id, productId, key, name: key });

describe('withCarStatusRole', () => {
  const current = [role('cs-desk', 'carstatus', 'front_desk'), role('ig-editor', 'instagram')];

  it('swaps the CarStatus role and keeps the rest', () => {
    expect(withCarStatusRole(current, 'cs-owner')).toEqual(['ig-editor', 'cs-owner']);
  });

  it('drops the CarStatus role when given none', () => {
    expect(withCarStatusRole(current, null)).toEqual(['ig-editor']);
  });
});

describe('toTeamMember', () => {
  it('reads a role CarStatus does not know as none', () => {
    const member = toTeamMember({
      id: 'm1',
      email: 'a@b.c',
      fullName: null,
      tenantRole: 'User',
      status: 'suspended',
      productRoles: [role('cs-mech', 'carstatus', 'mechanic')],
    });

    expect(member).toMatchObject({ isAdmin: false, status: 'suspended', role: null });
  });
});
