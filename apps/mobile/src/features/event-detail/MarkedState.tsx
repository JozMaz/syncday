import { View } from 'react-native';
import { t } from '@/i18n';
import type { Ramp } from '@/theme';
import { Icon, Pressable, Row, Text } from '@/ui';

const HEIGHT = 56;

/** Once marked, the same spot says so and offers the way back. */
export function MarkedState({ ramp, done, onUndo }: { ramp: Ramp; done: boolean; onUndo: () => void }) {
  return (
    <Row gap="sm" align="center">
      <View
        style={{
          flex: 1,
          height: HEIGHT,
          borderRadius: HEIGHT / 2,
          backgroundColor: done ? ramp.base : 'transparent',
          borderWidth: 1,
          borderColor: done ? ramp.base : ramp.border,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Row gap="sm" align="center">
          <Icon
            name={done ? 'checkmark.circle.fill' : 'forward.end.fill'}
            size={17}
            tint={done ? ramp.onBase : ramp.text}
            effect="bounce"
          />
          <Text variant="headline" tint={done ? ramp.onBase : ramp.text}>
            {done ? t('event.done') : t('event.skipped')}
          </Text>
        </Row>
      </View>

      <Pressable
        haptic="selection"
        onPress={onUndo}
        accessibilityRole="button"
        style={{ height: HEIGHT, paddingHorizontal: 18, justifyContent: 'center' }}
      >
        <Text variant="callout" color="secondary">
          {t('event.undo')}
        </Text>
      </Pressable>
    </Row>
  );
}
