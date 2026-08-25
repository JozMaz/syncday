import { useContext, useMemo } from 'react';
import { ThemeContext } from './ThemeContext';
import type { Theme } from './tokens';

export function useTheme(): Theme {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used inside <ThemeProvider>');
  return context.theme;
}

export function useThemeSettings() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useThemeSettings must be used inside <ThemeProvider>');
  return context.settings;
}

/** Builds theme-dependent styles once per theme instead of on every render. */
export function useThemedStyles<T>(factory: (theme: Theme) => T): T {
  const theme = useTheme();
  return useMemo(() => factory(theme), [theme, factory]);
}
