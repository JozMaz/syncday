import type { NativeStackNavigationOptions } from 'expo-router';
import type { Theme } from '@/theme';
import { tabStackOptions } from './stackOptions';

/** Android has no page sheet: a full screen that rises from the bottom, closed from its action bar. */
export function modalOptions(theme: Theme): NativeStackNavigationOptions {
  return {
    ...tabStackOptions(theme),
    presentation: 'modal',
    animation: 'slide_from_bottom',
    headerShown: true,
  };
}
