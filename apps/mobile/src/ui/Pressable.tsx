import * as Haptics from 'expo-haptics';
import {
  Pressable as RNPressable,
  type PressableProps as RNPressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { SPRING } from './motion';

export interface PressableProps extends Omit<RNPressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  haptic?: 'light' | 'medium' | 'selection' | 'none';
  dimOnPress?: boolean;
  /** Shrinks slightly under the finger, the way a card gives when pressed. */
  scaleOnPress?: boolean;
}

const HAPTIC_RUNNERS = {
  light: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
  medium: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium),
  selection: () => Haptics.selectionAsync(),
  none: () => Promise.resolve(),
};

const PRESSED_SCALE = 0.97;

export function Pressable({
  haptic = 'light',
  dimOnPress = true,
  scaleOnPress = false,
  onPress,
  onPressIn,
  onPressOut,
  style,
  ...rest
}: PressableProps) {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const scaled = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const animate = scaleOnPress && !reduceMotion;

  const pressable = (
    <RNPressable
      onPress={(event) => {
        void HAPTIC_RUNNERS[haptic]();
        onPress?.(event);
      }}
      onPressIn={(event) => {
        if (animate) scale.value = withSpring(PRESSED_SCALE, SPRING.snappy);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        if (animate) scale.value = withSpring(1, SPRING.gentle);
        onPressOut?.(event);
      }}
      style={({ pressed }) => [
        scaleOnPress ? { flexGrow: 1 } : style,
        dimOnPress && pressed ? { opacity: 0.6 } : null,
      ]}
      {...rest}
    />
  );

  if (!scaleOnPress) return pressable;

  // The caller's layout goes on the wrapper so the whole block scales as one.
  return <Animated.View style={[style, scaled]}>{pressable}</Animated.View>;
}
