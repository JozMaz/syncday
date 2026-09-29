import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useTheme } from '@/theme';
import type { IconProps } from './Icon.types';
import { materialFor } from './icons/sfToMaterial';

export type { IconProps };

/** Material glyphs sit a touch smaller than SF Symbols at the same point size. */
const OPTICAL_SCALE = 1.15;

export function Icon({ name, size = 20, tint }: IconProps) {
  const theme = useTheme();

  return (
    <MaterialCommunityIcons
      name={materialFor(name)}
      size={Math.round(size * OPTICAL_SCALE)}
      color={tint ?? theme.color.text}
    />
  );
}
