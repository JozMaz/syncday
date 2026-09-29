import { useEffect, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useTheme } from '@/theme';
import { TIMING } from './motion';

interface Props {
  progress: number;
  size: number;
  thickness?: number;
  tint: string;
  track?: string;
  children?: ReactNode;
}

interface HalfProps {
  side: 'right' | 'left';
  size: number;
  thickness: number;
  tint: string;
  progress: SharedValue<number>;
}

/**
 * Each half clips a half-bordered circle and rotates it into view: the right
 * one covers 0–50 %, the left one the rest.
 */
function Half({ side, size, thickness, tint, progress }: HalfProps) {
  const right = side === 'right';

  const rotation = useAnimatedStyle(() => {
    const share = right ? Math.min(progress.value, 0.5) : Math.max(progress.value - 0.5, 0);
    return { transform: [{ rotate: `${-135 + share * 360}deg` }] };
  });

  return (
    <View
      style={{
        position: 'absolute',
        left: right ? size / 2 : 0,
        width: size / 2,
        height: size,
        overflow: 'hidden',
      }}
    >
      <Animated.View
        style={[
          {
            position: 'absolute',
            left: right ? -size / 2 : 0,
            width: size,
            height: size,
            borderRadius: size / 2,
            borderWidth: thickness,
            borderColor: 'transparent',
            ...(right
              ? { borderTopColor: tint, borderRightColor: tint }
              : { borderBottomColor: tint, borderLeftColor: tint }),
          },
          rotation,
        ]}
      />
    </View>
  );
}

export function Ring({ progress, size, thickness = 6, tint, track, children }: Props) {
  const theme = useTheme();
  const value = useSharedValue(0);

  useEffect(() => {
    value.value = withTiming(Math.min(1, Math.max(0, progress)), TIMING.slow);
  }, [progress, value]);

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: thickness,
          borderColor: track ?? theme.color.surfaceSunken,
        }}
      />
      <Half side="right" size={size} thickness={thickness} tint={tint} progress={value} />
      <Half side="left" size={size} thickness={thickness} tint={tint} progress={value} />
      {children}
    </View>
  );
}
