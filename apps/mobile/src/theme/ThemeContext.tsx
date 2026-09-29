import {
  effectiveAccent,
  effectiveThemeId,
  type Plan,
  type ThemeMode,
  type UserSettings,
} from '@scheduler/core';
import { createContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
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

export function ThemeProvider({ settings, plan, children }: Props) {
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
