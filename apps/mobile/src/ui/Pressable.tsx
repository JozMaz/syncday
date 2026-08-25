import * as Haptics from 'expo-haptics';
import {
  Pressable as RNPressable,
  type PressableProps as RNPressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

export interface PressableProps extends Omit<RNPressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  haptic?: 'light' | 'medium' | 'selection' | 'none';
  dimOnPress?: boolean;
}

const HAPTIC_RUNNERS = {
  light: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
  medium: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium),
  selection: () => Haptics.selectionAsync(),
  none: () => Promise.resolve(),
};

export function Pressable({
  haptic = 'light',
  dimOnPress = true,
  onPress,
  style,
  ...rest
}: PressableProps) {
  return (
    <RNPressable
      onPress={(event) => {
        void HAPTIC_RUNNERS[haptic]();
        onPress?.(event);
      }}
      style={({ pressed }) => [style, dimOnPress && pressed ? { opacity: 0.6 } : null]}
      {...rest}
    />
  );
}
