import { describe, expect, it } from 'vitest';

import { navigationGroups } from './shell.constants';
import {
  getActiveHref,
  getGroupBadge,
  getMissingModule,
  getVisibleGroups,
  isGroupActive,
  type NavigationGroup,
} from './shell.types';

import { routes } from '@/shared';

const ALL_MODULES = ['workshop', 'portal', 'maintenance', 'repairs'] as const;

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
      getVisibleGroups([{ id: 'admin', label: 'Administración', items: [] }], {
        badges: {},
        modules: ALL_MODULES,
      })
    ).toEqual([]);
  });

  it('attaches badges to their items and sums them on the group', () => {
    const groups = getVisibleGroups(navigationGroups, {
      badges: { [routes.appointments]: 3 },
      modules: ALL_MODULES,
    });
    const workshop = findGroup(groups, 'workshop');

    expect(workshop.items.find((item) => item.href === routes.appointments)?.badge).toBe(3);
    expect(getGroupBadge(workshop)).toBe(3);
    expect(getGroupBadge(findGroup(groups, 'settings'))).toBe(0);
  });

  it('leaves out the sections the plan does not include', () => {
    const groups = getVisibleGroups(navigationGroups, { badges: {}, modules: ['workshop'] });

    expect(findGroup(groups, 'workshop').items.map((item) => item.href)).toEqual([
      routes.serviceOrders,
      routes.serviceOrderBoard,
    ]);
    expect(findGroup(groups, 'vehicles').items.map((item) => item.href)).toEqual([
      routes.vehicles,
      routes.history,
    ]);
    expect(findGroup(groups, 'settings').items.map((item) => item.href)).not.toContain(
      routes.repairTemplates
    );
  });

  it('shows the team to owners only', () => {
    const settingsHrefs = (isOwner: boolean) =>
      findGroup(
        getVisibleGroups(navigationGroups, { badges: {}, modules: ALL_MODULES, isOwner }),
        'settings'
      ).items.map((item) => item.href);

    expect(settingsHrefs(true)).toContain(routes.team);
    expect(settingsHrefs(false)).not.toContain(routes.team);
  });
});

describe('getMissingModule', () => {
  it('names the module a screen outside the plan needs, deep links included', () => {
    expect(getMissingModule(navigationGroups, routes.repairJob('r-1'), ['workshop'])).toBe(
      'repairs'
    );
    expect(getMissingModule(navigationGroups, routes.maintenancePlans, ['workshop'])).toBe(
      'maintenance'
    );
  });

  it('is null for the base screens and for what the plan includes', () => {
    expect(getMissingModule(navigationGroups, routes.vehicles, ['workshop'])).toBeNull();
    expect(getMissingModule(navigationGroups, routes.appointments, ALL_MODULES)).toBeNull();
    expect(getMissingModule(navigationGroups, '/account', ['workshop'])).toBeNull();
  });
});

describe('getActiveHref', () => {
  it('matches home only on itself', () => {
    expect(getActiveHref(navigationGroups, routes.home)).toBe(routes.home);
  });

  it('matches nested screens to their section', () => {
    expect(getActiveHref(navigationGroups, `${routes.vehicles}/abc`)).toBe(routes.vehicles);
    expect(getActiveHref(navigationGroups, routes.serviceOrder('o-1'))).toBe(routes.serviceOrders);
  });

  it('prefers the deepest section when one lives under another', () => {
    expect(getActiveHref(navigationGroups, routes.serviceOrderBoard)).toBe(
      routes.serviceOrderBoard
    );
    expect(getActiveHref(navigationGroups, routes.repairTemplates)).toBe(routes.repairTemplates);
    expect(getActiveHref(navigationGroups, routes.repairJob('r-1'))).toBe(routes.repairJobs);
  });

  it('matches nothing outside the navigation', () => {
    expect(getActiveHref(navigationGroups, routes.help)).toBeNull();
  });
});

describe('isGroupActive', () => {
  it('highlights the group that holds the active section', () => {
    const workshop = findGroup(navigationGroups, 'workshop');

    expect(isGroupActive(workshop, routes.appointments)).toBe(true);
    expect(isGroupActive(findGroup(navigationGroups, 'home'), routes.appointments)).toBe(false);
    expect(isGroupActive(workshop, null)).toBe(false);
  });
});
