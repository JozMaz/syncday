import { View } from 'react-native';
import { useTheme } from '@/theme';
import type { GlassSurfaceProps } from './GlassSurface.types';

export function GlassSurface({
  radius = 'lg',
  padded = false,
  style,
  intensity: _intensity,
  tint: _tint,
  interactive: _interactive,
  ...rest
}: GlassSurfaceProps) {
  const theme = useTheme();

  return (
    <View
      style={[
        {
          backgroundColor: theme.color.bgElevated,
          borderRadius: theme.radius[radius],
          borderWidth: 1,
          borderColor: theme.color.separator,
          padding: padded ? theme.spacing.lg : 0,
        },
        style,
      ]}
      {...rest}
    />
  );
}
