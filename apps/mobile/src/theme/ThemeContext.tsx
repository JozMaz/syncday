import {
  effectiveAccent,
  effectiveThemeId,
  type Plan,
  type ThemeMode,
  type UserSettings,
} from '@scheduler/core';
import { createContext, useLayoutEffect, useMemo, type ReactNode } from 'react';
import { Appearance, useColorScheme } from 'react-native';
import type { Scheme } from './palette';
import { buildTheme, type Theme } from './tokens';

export interface ThemeContextValue {
  theme: Theme;
  mode: ThemeMode;
  settings: UserSettings;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);

function resolveScheme(mode: ThemeMode, system: Scheme): Scheme {
  return mode === 'system' ? system : mode;
}

interface Props {
  settings: UserSettings;
  plan: Plan;
  children: ReactNode;
}

/**
 * A light or dark choice made in the app has to reach the native side too.
 * Our own colours follow `scheme`, but the tab bar, header buttons, pickers,
 * blurs and alerts take theirs from the window's interface style, which would
 * otherwise keep following the system. Overriding it keeps both in step, and
 * 'unspecified' hands it back to the system.
 */
function useNativeScheme(mode: ThemeMode) {
  useLayoutEffect(() => {
    Appearance.setColorScheme(mode === 'system' ? 'unspecified' : mode);
  }, [mode]);
}

export function ThemeProvider({ settings, plan, children }: Props) {
  useNativeScheme(settings.themeMode);
  const systemScheme: Scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const scheme = resolveScheme(settings.themeMode, systemScheme);
  const accent = effectiveAccent(settings, scheme, plan);
  const themeId = effectiveThemeId(settings.themeId, plan);

  const value = useMemo<ThemeContextValue>(
    () => ({ theme: buildTheme(scheme, accent, themeId), mode: settings.themeMode, settings }),
    [scheme, accent, themeId, settings],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
