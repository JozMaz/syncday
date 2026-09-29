import type { NativeStackNavigationOptions } from 'expo-router';
import type { Theme } from '@/theme';

/** Tab roots float their header over the content and let the title collapse on scroll. */
export function tabStackOptions(_theme: Theme): NativeStackNavigationOptions {
  return { headerTransparent: true };
}

export const LARGE_TITLE: NativeStackNavigationOptions = { headerLargeTitleEnabled: true };
