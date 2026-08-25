import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { View } from 'react-native';
import { useTheme } from '@/theme';
import type { GlassSurfaceProps } from './GlassSurface.types';

const supportsGlass = isLiquidGlassAvailable();

export function GlassSurface({
  intensity = 'regular',
  radius = 'lg',
  tint,
  interactive = false,
  padded = false,
  style,
  ...rest
}: GlassSurfaceProps) {
  const theme = useTheme();
  const shape = {
    borderRadius: theme.radius[radius],
    padding: padded ? theme.spacing.lg : 0,
    overflow: 'hidden' as const,
  };

  if (!supportsGlass) {
    return (
      <View
        style={[
          shape,
          {
            backgroundColor: theme.color.bgElevated,
            borderWidth: 1,
            borderColor: theme.color.separator,
          },
          style,
        ]}
        {...rest}
      />
    );
  }

  return (
    <GlassView
      glassEffectStyle={intensity}
      tintColor={tint}
      isInteractive={interactive}
      colorScheme={theme.scheme}
      style={[shape, style]}
      {...rest}
    />
  );
}
