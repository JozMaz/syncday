import { formatDuration } from '@scheduler/core';
import { View } from 'react-native';
import { useTheme } from '@/theme';
import { t } from '@/i18n';
import { Pressable, Row, Text } from '@/ui';
import { GAP_HEIGHT, RAIL_WIDTH } from './layout';

interface Props {
  startMinute: number;
  endMinute: number;
  onPress?: () => void;
}

export function GapRow({ startMinute, endMinute, onPress }: Props) {
  const theme = useTheme();
  const line = (
    <View style={{ flex: 1, height: 1, backgroundColor: theme.color.separator, opacity: 0.7 }} />
  );

  return (
    <Pressable onPress={onPress} haptic="selection" style={{ height: GAP_HEIGHT }}>
      <Row
        gap="md"
        align="center"
        style={{ flex: 1, paddingLeft: RAIL_WIDTH + theme.spacing.sm }}
      >
        {line}
        <Text variant="caption" color="tertiary">
          {t('today.free', { duration: formatDuration(endMinute - startMinute) })}
        </Text>
        {line}
      </Row>
    </Pressable>
  );
}
