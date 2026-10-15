import { describe, expect, it } from 'vitest';

import { navigationGroups } from './shell.constants';
import {
  getActiveHref,
  getGroupBadge,
  getInitials,
  getVisibleGroups,
  isGroupActive,
  type NavigationGroup,
} from './shell.types';

import { routes } from '@/shared';

const findGroup = (groups: NavigationGroup[], id: string): NavigationGroup => {
  const group = groups.find((candidate) => candidate.id === id);
  if (!group) {
    throw new Error(`No navigation group "${id}"`);
  }
  return group;
};

const labelsOf = (groups: NavigationGroup[]) =>
  groups.map((group) => [group.label, group.items.map((item) => item.label)]);

describe('getVisibleGroups', () => {
  it('hides owner-only sections from everybody else', () => {
    const forStaff = getVisibleGroups(navigationGroups, { canManageStaff: false, badges: {} });
    const forOwner = getVisibleGroups(navigationGroups, { canManageStaff: true, badges: {} });

    expect(labelsOf(forStaff)).toContainEqual(['Administración', ['Taller']]);
    expect(labelsOf(forOwner)).toContainEqual(['Administración', ['Equipo', 'Taller']]);
  });

  it('drops a group left with nothing visible', () => {
    const ownerOnly = findGroup(navigationGroups, 'admin').items.filter((item) => item.isOwnerOnly);
    const groups = getVisibleGroups([{ id: 'admin', label: 'Administración', items: ownerOnly }], {
      canManageStaff: false,
      badges: {},
    });

    expect(groups).toEqual([]);
  });

  it('attaches badges to their items and sums them on the group', () => {
    const groups = getVisibleGroups(navigationGroups, {
      canManageStaff: false,
      badges: { [routes.appointments]: 3 },
    });
    const work = findGroup(groups, 'work');

    expect(work.items.find((item) => item.href === routes.appointments)?.badge).toBe(3);
    expect(getGroupBadge(work)).toBe(3);
    expect(getGroupBadge(findGroup(groups, 'catalog'))).toBe(0);
  });
});

describe('getActiveHref', () => {
  it('matches home only on itself', () => {
    expect(getActiveHref(navigationGroups, routes.home)).toBe(routes.home);
  });

  it('matches nested screens to their section', () => {
    expect(getActiveHref(navigationGroups, `${routes.vehicles}/abc`)).toBe(routes.vehicles);
  });

  it('matches nothing outside the navigation', () => {
    expect(getActiveHref(navigationGroups, routes.account)).toBeNull();
  });
});

describe('isGroupActive', () => {
  it('highlights the group that holds the active section', () => {
    const work = findGroup(navigationGroups, 'work');

    expect(isGroupActive(work, routes.appointments)).toBe(true);
    expect(isGroupActive(findGroup(navigationGroups, 'home'), routes.appointments)).toBe(false);
    expect(isGroupActive(work, null)).toBe(false);
  });
});

describe('getInitials', () => {
  it('takes the first and last word', () => {
    expect(getInitials('Ana María Pérez')).toBe('AP');
    expect(getInitials('  alberto  ')).toBe('A');
  });

  it('never leaves the avatar empty', () => {
    expect(getInitials('   ')).toBe('?');
  });
});
