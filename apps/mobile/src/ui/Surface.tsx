import { View, type ViewProps } from 'react-native';
import { useTheme } from '@/theme';

export interface SurfaceProps extends ViewProps {
  level?: 'flat' | 'raised' | 'sunken';
  radius?: 'sm' | 'md' | 'lg' | 'xl' | 'pill' | 'none';
  bordered?: boolean;
  padded?: boolean;
}

export function Surface({
  level = 'raised',
  radius = 'lg',
  bordered = false,
  padded = false,
  style,
  ...rest
}: SurfaceProps) {
  const theme = useTheme();

  const background = {
    flat: theme.color.bg,
    raised: theme.color.surface,
    sunken: theme.color.surfaceSunken,
  }[level];

  return (
    <View
      style={[
        {
          backgroundColor: background,
          borderRadius: radius === 'none' ? 0 : theme.radius[radius],
          borderWidth: bordered ? 1 : 0,
          borderColor: theme.color.separator,
          padding: padded ? theme.spacing.lg : 0,
        },
        style,
      ]}
      {...rest}
    />
  );
}
