import { formatDuration } from '@scheduler/core';
import { View } from 'react-native';
import { useTheme } from '@/theme';
import { t } from '@/i18n';
import { Icon, Pressable, Row, Text } from '@/ui';
import { GAP_HEIGHT, RAIL_WIDTH } from './layout';

interface Props {
  startMinute: number;
  endMinute: number;
  onPress?: () => void;
  /** Offers suggestions for the gap; left out where filling makes no sense. */
  onFill?: () => void;
}

const FILLABLE_MIN = 15;

function FillPill({ onPress }: { onPress: () => void }) {
  const theme = useTheme();

  return (
    <Pressable
      onPress={onPress}
      haptic="selection"
      scaleOnPress
      dimOnPress={false}
      hitSlop={8}
      style={{
        borderRadius: theme.radius.pill,
        paddingHorizontal: 8,
        paddingVertical: 3,
        backgroundColor: theme.color.accentSoft,
      }}
    >
      <Row gap="xs" align="center">
        <Icon name="sparkles" size={10} tint={theme.color.accentText} effect="pulse" />
        <Text variant="caption" tint={theme.color.accentText} style={{ fontSize: 11 }}>
          {t('planning.fill')}
        </Text>
      </Row>
    </Pressable>
  );
}

export function GapRow({ startMinute, endMinute, onPress, onFill }: Props) {
  const theme = useTheme();
  const length = endMinute - startMinute;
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
          {t('today.free', { duration: formatDuration(length) })}
        </Text>
        {onFill && length >= FILLABLE_MIN ? <FillPill onPress={onFill} /> : null}
        {line}
      </Row>
    </Pressable>
  );
}
