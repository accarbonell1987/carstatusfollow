/**
 * Navigation types and the pure rules behind them: what a person sees, which section
 * is active and what a group's badge says. Kept apart from React so they are testable.
 */
import type { LucideIcon } from 'lucide-react';

import { routes } from '@/shared';

export interface NavigationItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** A count worth a look, such as requests waiting for an answer. */
  badge?: number | undefined;
  /** Shown only to owners; the API refuses everybody else anyway. */
  isOwnerOnly?: boolean | undefined;
}

export interface NavigationGroup {
  id: string;
  label: string;
  items: NavigationItem[];
}

interface VisibleGroupsOptions {
  canManageStaff: boolean;
  /** Badge counts keyed by item href. */
  badges: Record<string, number>;
}

/** Drops what the person may not see (and any group left empty) and attaches the badges. */
export function getVisibleGroups(
  groups: NavigationGroup[],
  { canManageStaff, badges }: VisibleGroupsOptions
): NavigationGroup[] {
  return groups
    .map((group) => ({
      ...group,
      items: group.items
        .filter((item) => canManageStaff || !item.isOwnerOnly)
        .map((item) => (item.href in badges ? { ...item, badge: badges[item.href] } : item)),
    }))
    .filter((group) => group.items.length > 0);
}

/**
 * The section the pathname belongs to. Home matches only itself, since every path starts
 * with it; screens outside the navigation, like the account, match nothing.
 */
export function getActiveHref(groups: NavigationGroup[], pathname: string): string | null {
  if (pathname === routes.home) {
    return routes.home;
  }
  const hrefs = groups.flatMap((group) => group.items.map((item) => item.href));
  return hrefs.find((href) => href !== routes.home && pathname.startsWith(href)) ?? null;
}

export function isGroupActive(group: NavigationGroup, activeHref: string | null): boolean {
  return group.items.some((item) => item.href === activeHref);
}

/** A group shows the sum of its items' badges, so a closed menu still flags pending work. */
export function getGroupBadge(group: NavigationGroup): number {
  return group.items.reduce((total, item) => total + (item.badge ?? 0), 0);
}

/** "Ana María Pérez" → "AP": the first and last word, for the avatar in the header. */
export function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return '?';
  }
  const first = words[0] ?? '';
  const last = words.length > 1 ? (words[words.length - 1] ?? '') : '';
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
}
