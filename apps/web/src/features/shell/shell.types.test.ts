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

describe('getVisibleGroups', () => {
  it('drops a group left with no items', () => {
    expect(
      getVisibleGroups([{ id: 'admin', label: 'Administración', items: [] }], { badges: {} })
    ).toEqual([]);
  });

  it('attaches badges to their items and sums them on the group', () => {
    const groups = getVisibleGroups(navigationGroups, {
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
    expect(getActiveHref(navigationGroups, routes.help)).toBeNull();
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
