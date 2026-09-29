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
const PILL_HEIGHT = 22;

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
        height: PILL_HEIGHT,
        borderRadius: PILL_HEIGHT / 2,
        paddingHorizontal: 9,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        backgroundColor: theme.color.accentSoft,
      }}
    >
      <Icon name="sparkles" size={10} tint={theme.color.accentText} effect="pulse" />
      {/* A line box close to the glyphs, so the word sits level with the icon. */}
      <Text variant="caption" tint={theme.color.accentText} style={{ fontSize: 11, lineHeight: 13 }}>
        {t('planning.fill')}
      </Text>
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
