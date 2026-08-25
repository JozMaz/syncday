import type { NativeStackNavigationOptions } from 'expo-router';
import type { Theme } from '@/theme';

/**
 * `pageSheet` maps to UIModalPresentationPageSheet. The corner radius stays
 * unset so UIKit matches the device — there is no public API for that value.
 *
 * Header and content share one background: the navigation theme's `card` colour
 * would otherwise paint the header white against the grouped-list grey below,
 * leaving a visible seam and a hairline across the sheet.
 *
 * Keep these options here rather than on a screen's own `Stack.Screen`:
 * `presentation` is applied when the screen mounts.
 */
export function modalOptions(theme: Theme): NativeStackNavigationOptions {
  return {
    presentation: 'pageSheet',
    headerShown: true,
    headerShadowVisible: false,
    headerStyle: { backgroundColor: theme.color.bg },
    contentStyle: { backgroundColor: theme.color.bg },
  };
}
