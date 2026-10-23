'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import type { SettingsSection } from '../shop-settings.constants';
import { toSettingsSection } from '../shop-settings.types';

/**
 * The open tab of the settings page, kept in `?section=` so a link (from the reception
 * assistant, from the help) opens the right one and reloading keeps it.
 */
export function useSettingsSection(available: readonly SettingsSection[]) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const section = toSettingsSection(searchParams.get('section'), available);

  const setSection = (next: SettingsSection) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next === 'profile') {
      params.delete('section');
    } else {
      params.set('section', next);
    }
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  return { section, setSection };
}
