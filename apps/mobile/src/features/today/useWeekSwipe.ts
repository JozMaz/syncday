import { useMemo } from 'react';
import { Gesture } from 'react-native-gesture-handler';
import { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

/** How far, as a share of the strip, a drag must travel to count as a page turn. */
const TURN_SHARE = 0.25;
const FLING_VELOCITY = 600;
const SLIDE_MS = 180;

/**
 * Drags the week strip with the finger and, past a quarter of its width or on a
 * fling, slides the week off and the next one in from the far side.
 * `onTurn(1)` means the following week.
 */
export function useWeekSwipe(width: number, onTurn: (direction: 1 | -1) => void) {
  const offset = useSharedValue(0);

  const gesture = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-12, 12])
        .failOffsetY([-12, 12])
        .onUpdate((event) => {
          offset.value = event.translationX;
        })
        .onEnd((event) => {
          const turned =
            Math.abs(event.translationX) > width * TURN_SHARE ||
            Math.abs(event.velocityX) > FLING_VELOCITY;
          if (!turned || width === 0) {
            offset.value = withTiming(0, { duration: SLIDE_MS });
            return;
          }
          const direction = event.translationX < 0 ? 1 : -1;
          offset.value = withTiming(-direction * width, { duration: SLIDE_MS }, (finished) => {
            if (!finished) return;
            scheduleOnRN(onTurn, direction);
            offset.value = direction * width;
            offset.value = withTiming(0, { duration: SLIDE_MS });
          });
        }),
    [offset, width, onTurn],
  );

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: offset.value }],
    opacity: width ? 1 - Math.min(0.6, Math.abs(offset.value) / width) : 1,
  }));

  return { gesture, style };
}
