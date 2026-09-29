import type { ViewStyle } from 'react-native';

export interface GlowSpec {
  color: string | null | undefined;
  opacity: number;
  radius: number;
  offsetY: number;
}

/** A soft coloured shadow under a card or badge. */
export function glow({ color, opacity, radius, offsetY }: GlowSpec): ViewStyle {
  return {
    shadowColor: color ?? 'transparent',
    shadowOpacity: color ? opacity : 0,
    shadowRadius: radius,
    shadowOffset: { width: 0, height: offsetY },
  };
}
