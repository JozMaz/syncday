import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { withAlpha } from '@/theme';
import { TIMING } from '@/ui';

/** The share of a running event already behind you, washed in behind the card. */
export function NowFill({ progress, tint }: { progress: number; tint: string }) {
  const width = useSharedValue(0);

  useEffect(() => {
    width.value = withTiming(Math.min(1, Math.max(0, progress)), TIMING.slow);
  }, [progress, width]);

  const fill = useAnimatedStyle(() => ({ width: `${width.value * 100}%` }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: withAlpha(tint, 0.14) }, fill]}
    />
  );
}
