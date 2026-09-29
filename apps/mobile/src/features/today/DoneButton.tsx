import * as Haptics from 'expo-haptics';
import { t } from '@/i18n';
import type { Ramp } from '@/theme';
import { Icon, Pressable, Row, Text } from '@/ui';

interface Props {
  done: boolean;
  ramp: Ramp;
  onPress: () => void;
}

export function DoneButton({ done, ramp, onPress }: Props) {
  return (
    <Pressable
      haptic="none"
      scaleOnPress
      dimOnPress={false}
      onPress={() => {
        if (!done) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        onPress();
      }}
      style={{
        alignSelf: 'flex-start',
        borderRadius: 999,
        paddingHorizontal: 14,
        paddingVertical: 8,
        backgroundColor: done ? ramp.soft : ramp.base,
        borderWidth: 1,
        borderColor: done ? ramp.border : ramp.base,
      }}
    >
      <Row gap="xs" align="center">
        <Icon
          name={done ? 'checkmark.circle.fill' : 'checkmark'}
          size={14}
          tint={done ? ramp.text : ramp.onBase}
          effect="bounce"
          trigger={done}
        />
        <Text variant="callout" tint={done ? ramp.text : ramp.onBase}>
          {done ? t('today.done') : t('today.markDone')}
        </Text>
      </Row>
    </Pressable>
  );
}
