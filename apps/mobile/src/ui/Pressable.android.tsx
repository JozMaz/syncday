import * as Haptics from 'expo-haptics';
import { Pressable as RNPressable } from 'react-native';
import { useTheme } from '@/theme';
import type { PressableProps } from './Pressable.types';

export type { PressableProps };

/**
 * Android answers a touch with an ink ripple rather than a fade or a squeeze,
 * and keeps vibration for moments that commit something, not every tap.
 */
export function Pressable({
  haptic = 'light',
  dimOnPress: _dim,
  scaleOnPress: _scale,
  onPress,
  style,
  ...rest
}: PressableProps) {
  const theme = useTheme();

  return (
    <RNPressable
      android_ripple={{ color: theme.color.ripple, foreground: true }}
      onPress={(event) => {
        if (haptic === 'medium') void Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Confirm);
        onPress?.(event);
      }}
      style={style}
      {...rest}
    />
  );
}
