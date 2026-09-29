import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useTheme } from '@/theme';
import { TIMING } from './motion';

export interface ProgressBarProps {
  value: number;
  tint?: string;
  track?: string;
  height?: number;
}

export function ProgressBar({ value, tint, track, height = 6 }: ProgressBarProps) {
  const theme = useTheme();
  const clamped = Math.min(1, Math.max(0, value));
  const progress = useSharedValue(clamped);

  useEffect(() => {
    progress.value = withTiming(clamped, TIMING.slow);
  }, [clamped, progress]);

  const fill = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));

  return (
    <View
      style={{
        height,
        borderRadius: height / 2,
        backgroundColor: track ?? theme.color.surfaceSunken,
        overflow: 'hidden',
      }}
    >
      <Animated.View
        style={[
          { height: '100%', borderRadius: height / 2, backgroundColor: tint ?? theme.color.accent },
          fill,
        ]}
      />
    </View>
  );
}
