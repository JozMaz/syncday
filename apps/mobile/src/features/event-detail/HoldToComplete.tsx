import * as Haptics from 'expo-haptics';
import { StyleSheet } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { t } from '@/i18n';
import { withAlpha, type Ramp } from '@/theme';
import { Icon, Pressable, Row, Text, TIMING } from '@/ui';

interface Props {
  ramp: Ramp;
  onComplete: () => void;
  onSkip: () => void;
}

const HOLD_MS = 650;
const HEIGHT = 56;

/**
 * Finishing something deserves a beat of intent, so the button fills under a
 * held finger and only marks it done once full. Letting go early drains it.
 */
export function HoldToComplete({ ramp, onComplete, onSkip }: Props) {
  const progress = useSharedValue(0);

  const complete = () => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onComplete();
  };

  const start = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    progress.value = withTiming(1, { duration: HOLD_MS, easing: Easing.inOut(Easing.quad) }, (finished) => {
      if (finished) scheduleOnRN(complete);
    });
  };

  const release = () => {
    if (progress.value < 1) progress.value = withTiming(0, TIMING.fast);
  };

  const fill = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));

  return (
    <Row gap="sm" align="center">
      <Pressable
        haptic="none"
        dimOnPress={false}
        scaleOnPress
        onPressIn={start}
        onPressOut={release}
        accessibilityRole="button"
        accessibilityLabel={t('event.holdToComplete')}
        accessibilityActions={[{ name: 'activate' }]}
        onAccessibilityAction={complete}
        style={{
          flex: 1,
          height: HEIGHT,
          borderRadius: HEIGHT / 2,
          backgroundColor: ramp.soft,
          borderWidth: 1,
          borderColor: ramp.border,
          overflow: 'hidden',
          justifyContent: 'center',
        }}
      >
        <Animated.View style={[styles.fill, { backgroundColor: withAlpha(ramp.base, 0.4) }, fill]} />
        <Row gap="sm" align="center" justify="center">
          <Icon name="checkmark" size={16} tint={ramp.text} />
          <Text variant="headline" tint={ramp.text}>
            {t('event.holdToComplete')}
          </Text>
        </Row>
      </Pressable>

      <Pressable
        haptic="selection"
        onPress={onSkip}
        accessibilityRole="button"
        accessibilityLabel={t('event.skip')}
        style={{ height: HEIGHT, paddingHorizontal: 18, justifyContent: 'center' }}
      >
        <Text variant="callout" color="secondary">
          {t('event.skip')}
        </Text>
      </Pressable>
    </Row>
  );
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', top: 0, bottom: 0, left: 0 },
});
