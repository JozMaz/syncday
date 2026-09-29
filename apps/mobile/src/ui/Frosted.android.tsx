import { View } from 'react-native';
import { useTheme, withAlpha } from '@/theme';
import type { FrostedProps } from './Frosted.types';

/** Android dims what is behind and draws the menu on a solid surface; a live blur needs a target view. */
export function Frosted({ tone, style, children }: FrostedProps) {
  const theme = useTheme();

  const surface =
    tone === 'backdrop'
      ? { backgroundColor: withAlpha('#000000', 0.45) }
      : { backgroundColor: theme.color.bgElevated };

  return <View style={[surface, style]}>{children}</View>;
}
