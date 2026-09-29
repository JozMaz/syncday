import type { ViewStyle } from 'react-native';
import { withAlpha } from './color/oklch';
import type { GlowSpec } from './glow';

export type { GlowSpec };

/** Android ignores `shadow*`; a box shadow draws the same glow, its blur twice the iOS radius. */
export function glow({ color, opacity, radius, offsetY }: GlowSpec): ViewStyle {
  if (!color || opacity === 0) return {};
  return { boxShadow: `0 ${offsetY}px ${radius * 2}px ${withAlpha(color, opacity)}` };
}
