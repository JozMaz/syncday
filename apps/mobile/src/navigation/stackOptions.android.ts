import type { NativeStackNavigationOptions } from 'expo-router';
import type { Theme } from '@/theme';

/**
 * A solid 56dp action bar with a start-aligned medium title, flush with the
 * page so no seam shows, and the system transition so predictive back works.
 */
export function tabStackOptions(theme: Theme): NativeStackNavigationOptions {
  return {
    headerTransparent: false,
    headerShadowVisible: false,
    headerStyle: { backgroundColor: theme.color.bg },
    headerTintColor: theme.color.text,
    headerTitleStyle: { fontSize: 20, fontWeight: '500', color: theme.color.text },
    contentStyle: { backgroundColor: theme.color.bg },
    animation: 'default',
  };
}

export const LARGE_TITLE: NativeStackNavigationOptions = {};
