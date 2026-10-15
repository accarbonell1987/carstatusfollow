import { describe, expect, it } from 'vitest';

import { EMPTY_MEMBER_FORM } from './staff.constants';
import { isMemberFormComplete, sortMembers, toStaffMemberCreate } from './staff.types';
import type { StaffMember } from './staff.types';

const member = (name: string, role: StaffMember['role']): StaffMember => ({
  id: name,
  name,
  email: `${name}@taller.com`,
  role,
  hasOtherShops: false,
});

describe('isMemberFormComplete', () => {
  it('waits for a name, an email and a long enough password', () => {
    const form = { ...EMPTY_MEMBER_FORM, name: 'Ana', email: 'ana@taller.com' };

    expect(isMemberFormComplete({ ...form, password: 'corta' })).toBe(false);
    expect(isMemberFormComplete({ ...form, password: 'larga-clave' })).toBe(true);
    expect(isMemberFormComplete({ ...form, name: ' ', password: 'larga-clave' })).toBe(false);
  });
});

describe('toStaffMemberCreate', () => {
  it('trims name and email but never the password', () => {
    expect(
      toStaffMemberCreate({
        name: ' Ana ',
        email: ' ana@taller.com ',
        role: 'front_desk',
        password: ' clave con espacios ',
      })
    ).toEqual({
      name: 'Ana',
      email: 'ana@taller.com',
      role: 'front_desk',
      password: ' clave con espacios ',
    });
  });
});

describe('sortMembers', () => {
  it('puts owners first and the rest by name', () => {
    const sorted = sortMembers([
      member('Zoe', 'mechanic'),
      member('Beto', 'owner'),
      member('Ana', 'front_desk'),
    ]);

    expect(sorted.map(({ name }) => name)).toEqual(['Beto', 'Ana', 'Zoe']);
  });
});
