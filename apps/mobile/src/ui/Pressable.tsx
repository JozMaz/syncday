import * as Haptics from 'expo-haptics';
import { Pressable as RNPressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { SPRING } from './motion';
import type { PressableProps } from './Pressable.types';

export type { PressableProps };

const HAPTIC_RUNNERS = {
  light: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
  medium: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium),
  selection: () => Haptics.selectionAsync(),
  none: () => Promise.resolve(),
};

const PRESSED_SCALE = 0.97;

const CONTENT_LAYOUT = [
  'alignItems',
  'justifyContent',
  'flexDirection',
  'flexWrap',
  'alignContent',
  'gap',
  'rowGap',
  'columnGap',
] as const;

/**
 * With `scaleOnPress` the caller's box moves to the scaling wrapper, so the
 * touch area inside must fill it and lay out the children the way the caller
 * asked; otherwise an icon in a round button sits at the top instead of the middle.
 */
function innerLayout(style: StyleProp<ViewStyle>): ViewStyle {
  const flat = StyleSheet.flatten(style) ?? {};
  const layout: ViewStyle = { flexGrow: 1, alignSelf: 'stretch' };
  for (const key of CONTENT_LAYOUT) {
    if (flat[key] !== undefined) Object.assign(layout, { [key]: flat[key] });
  }
  return layout;
}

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
        scaleOnPress ? innerLayout(style) : style,
        dimOnPress && pressed ? { opacity: 0.6 } : null,
      ]}
      {...rest}
    />
  );

  if (!scaleOnPress) return pressable;

  // The caller's layout goes on the wrapper so the whole block scales as one.
  return <Animated.View style={[style, scaled]}>{pressable}</Animated.View>;
}
