import { BlurView } from 'expo-blur';
import { useTheme } from '@/theme';
import type { FrostedProps } from './Frosted.types';

export function Frosted({ tone, style, children }: FrostedProps) {
  const theme = useTheme();
  const dark = theme.scheme === 'dark';

  return tone === 'backdrop' ? (
    <BlurView intensity={40} tint={dark ? 'dark' : 'light'} style={style}>
      {children}
    </BlurView>
  ) : (
    <BlurView intensity={80} tint={dark ? 'systemMaterialDark' : 'systemMaterialLight'} style={style}>
      {children}
    </BlurView>
  );
}
