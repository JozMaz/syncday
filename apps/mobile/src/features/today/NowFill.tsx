import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { withAlpha } from '@/theme';
import { TIMING } from '@/ui';

/**
 * The share of a running event already behind you, washed in from the top so
 * it runs the same way as time does down the day list.
 */
export function NowFill({ progress, tint }: { progress: number; tint: string }) {
  const share = useSharedValue(0);

  useEffect(() => {
    share.value = withTiming(Math.min(1, Math.max(0, progress)), TIMING.slow);
  }, [progress, share]);

  const fill = useAnimatedStyle(() => ({ height: `${share.value * 100}%` }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.fill, { backgroundColor: withAlpha(tint, 0.14) }, fill]}
    />
  );
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', top: 0, left: 0, right: 0 },
});
