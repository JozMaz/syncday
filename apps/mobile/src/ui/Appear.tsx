import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  FadeOut,
  withDelay,
  withTiming,
  type EntryAnimationsValues,
} from 'react-native-reanimated';
import { LAYOUT, RISE, TIMING } from './motion';

interface Props {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Staggers entrance so a list resolves in sequence rather than all at once. */
  index?: number;
  staggerMs?: number;
}

function rising(delayMs: number) {
  return (_values: EntryAnimationsValues) => {
    'worklet';
    return {
      initialValues: { opacity: 0, transform: [{ translateY: RISE }] },
      animations: {
        opacity: withDelay(delayMs, withTiming(1, TIMING.base)),
        transform: [{ translateY: withDelay(delayMs, withTiming(0, TIMING.base)) }],
      },
    };
  };
}

export function Appear({ children, style, index = 0, staggerMs = 28 }: Props) {
  return (
    <Animated.View
      style={style}
      entering={rising(index * staggerMs)}
      exiting={FadeOut.duration(TIMING.fast.duration)}
      layout={LAYOUT}
    >
      {children}
    </Animated.View>
  );
}
