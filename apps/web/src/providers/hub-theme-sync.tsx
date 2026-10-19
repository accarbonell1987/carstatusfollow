'use client';

import { isValidTheme } from '@core/config/styles/themes/registry';
import { useColorTheme } from '@core/shared/providers';
import { useTheme } from 'next-themes';
import { useEffect } from 'react';

import { hubSession } from '@/lib/api';

/**
 * Takes the tenant's visual style from the core-platform hub: its color theme and the
 * user's light/dark mode. CarStatus keeps its own layouts and components; only the theme
 * tokens change. An unknown theme name is ignored, so the screen never lands on a
 * stylesheet that was not generated.
 */
export function HubThemeSync(): null {
  const { setColorTheme } = useColorTheme();
  const { setTheme } = useTheme();

  useEffect(
    () =>
      hubSession.subscribeToTheme(({ colorTheme, mode }) => {
        if (isValidTheme(colorTheme)) {
          setColorTheme(colorTheme);
        }
        setTheme(mode);
      }),
    [setColorTheme, setTheme]
  );

  return null;
}
