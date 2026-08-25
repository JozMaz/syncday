import { DarkTheme, DefaultTheme, type Theme as NavigationTheme } from 'expo-router';
import type { Theme } from './tokens';

export function toNavigationTheme(theme: Theme): NavigationTheme {
  const base = theme.scheme === 'dark' ? DarkTheme : DefaultTheme;
  return {
    ...base,
    dark: theme.scheme === 'dark',
    colors: {
      ...base.colors,
      primary: theme.color.accent,
      background: theme.color.bg,
      card: theme.color.bgElevated,
      text: theme.color.text,
      border: theme.color.separator,
      notification: theme.color.accent,
    },
  };
}
