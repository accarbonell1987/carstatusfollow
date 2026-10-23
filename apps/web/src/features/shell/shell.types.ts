/**
 * Navigation types and the pure rules behind them: what a person sees, which section
 * is active, what a group's badge says and which sections the plan leaves out. Kept apart
 * from React so they are testable.
 */
import type { LucideIcon } from 'lucide-react';

import { routes } from '@/shared';
import type { PlanModule } from '@/types/entities';

export interface NavigationItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** A count worth a look, such as requests waiting for an answer. */
  badge?: number | undefined;
  /** The plan module the section needs; without one, every plan has it. */
  module?: PlanModule | undefined;
  /** Shown to owners only, like the team: the rest of the staff could not use it. */
  isOwnerOnly?: boolean | undefined;
}

export interface NavigationGroup {
  id: string;
  label: string;
  items: NavigationItem[];
}

interface VisibleGroupsOptions {
  /** Badge counts keyed by item href. */
  badges: Record<string, number>;
  /** What the plan includes: sections that need anything else are left out. */
  modules: readonly PlanModule[];
  /** Without it, the owner-only sections are left out too. */
  isOwner?: boolean | undefined;
}

/**
 * Attaches the badges, drops the sections outside the plan or the person's role and any
 * group left empty.
 */
export function getVisibleGroups(
  groups: NavigationGroup[],
  { badges, modules, isOwner = false }: VisibleGroupsOptions
): NavigationGroup[] {
  return groups
    .map((group) => ({
      ...group,
      items: group.items
        .filter((item) => item.module === undefined || modules.includes(item.module))
        .filter((item) => isOwner || item.isOwnerOnly !== true)
        .map((item) => (item.href in badges ? { ...item, badge: badges[item.href] } : item)),
    }))
    .filter((group) => group.items.length > 0);
}

/**
 * The section the pathname belongs to. Home matches only itself, since every path starts
 * with it; screens outside the navigation, like the account, match nothing. The longest
 * matching section wins, so the board (`/orders/board`) is not mistaken for the orders list.
 */
export function getActiveHref(groups: NavigationGroup[], pathname: string): string | null {
  if (pathname === routes.home) {
    return routes.home;
  }
  const hrefs = groups.flatMap((group) => group.items.map((item) => item.href));
  return hrefs
    .filter((href) => href !== routes.home && isUnderSection(pathname, href))
    .reduce<string | null>(
      (best, href) => (best !== null && best.length >= href.length ? best : href),
      null
    );
}

/** `/orders` covers `/orders/abc`, not `/ordersx`. */
function isUnderSection(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function isGroupActive(group: NavigationGroup, activeHref: string | null): boolean {
  return group.items.some((item) => item.href === activeHref);
}

/** A group shows the sum of its items' badges, so a closed menu still flags pending work. */
export function getGroupBadge(group: NavigationGroup): number {
  return group.items.reduce((total, item) => total + (item.badge ?? 0), 0);
}

/**
 * The module the plan lacks for the screen at pathname, or null when the plan opens it.
 * Covers every screen under a section, so a saved link to a repair hits it too.
 */
export function getMissingModule(
  groups: NavigationGroup[],
  pathname: string,
  modules: readonly PlanModule[]
): PlanModule | null {
  const activeHref = getActiveHref(groups, pathname);
  const item = groups.flatMap((group) => group.items).find(({ href }) => href === activeHref);
  return item?.module !== undefined && !modules.includes(item.module) ? item.module : null;
}
