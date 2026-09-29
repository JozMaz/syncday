import * as Haptics from 'expo-haptics';
import { useEffect } from 'react';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '@/theme';
import { Icon } from './Icon';
import { SPRING, TIMING } from './motion';
import { Pressable } from './Pressable';

interface Props {
  done: boolean;
  onToggle?: () => void;
  size?: number;
  tint?: string;
  /** Colour of the tick on the filled circle. */
  onTint?: string;
  /**
   * Outline and backing of the empty circle. Defaults to a hairline grey, which
   * vanishes on a coloured card; pass the card's own colour there.
   */
  ring?: string;
  hollow?: string;
  symbol?: string;
}

/**
 * A round tick box that fills with a small pop and a success buzz, so checking
 * something off feels like it landed.
 */
export function AnimatedCheck({
  done,
  onToggle,
  size = 24,
  tint,
  onTint,
  ring,
  hollow = 'transparent',
  symbol = 'checkmark',
}: Props) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const fill = tint ?? theme.color.accent;
  const scale = useSharedValue(1);
  const filled = useSharedValue(done ? 1 : 0);

  useEffect(() => {
    filled.value = withTiming(done ? 1 : 0, TIMING.fast);
    if (done && !reduceMotion) {
      scale.value = withSequence(withSpring(1.18, SPRING.snappy), withSpring(1, SPRING.gentle));
    }
  }, [done, filled, scale, reduceMotion]);

  const circle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    backgroundColor: filled.value > 0.5 ? fill : hollow,
    borderWidth: (1 - filled.value) * (ring ? 2 : 1.5),
  }));

  const body = (
    <Animated.View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          alignItems: 'center',
          justifyContent: 'center',
          borderColor: ring ?? theme.color.separator,
        },
        circle,
      ]}
    >
      {done ? (
        <Icon
          name={symbol}
          size={size * 0.54}
          tint={onTint ?? theme.color.onAccent}
          weight="bold"
          effect="pop"
        />
      ) : null}
    </Animated.View>
  );

  if (!onToggle) return body;

  return (
    <Pressable
      haptic="none"
      dimOnPress={false}
      hitSlop={10}
      onPress={() => {
        void (done
          ? Haptics.selectionAsync()
          : Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
        onToggle();
      }}
    >
      {body}
    </Pressable>
  );
}
