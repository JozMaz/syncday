import { formatDuration, formatRange, type OverlapWindow, type Span } from '@scheduler/core';
import { t } from '@/i18n';
import { useTheme, withAlpha } from '@/theme';
import { Icon, Row, Text } from '@/ui';

const HEIGHT = 22;

interface Props {
  window: OverlapWindow;
  /** The clashing event, so a clash covering all of it need not repeat its times. */
  event: Span;
}

/** Exactly which stretch two events share. */
export function OverlapPill({ window, event }: Props) {
  const theme = useTheme();
  const duration = formatDuration(window.minutes);
  const whole = window.startMinute === event.startMinute && window.endMinute === event.endMinute;

  return (
    <Row
      gap="xs"
      align="center"
      style={{
        alignSelf: 'flex-start',
        height: HEIGHT,
        borderRadius: HEIGHT / 2,
        paddingHorizontal: 8,
        backgroundColor: withAlpha(theme.color.danger, 0.12),
      }}
    >
      <Icon name="exclamationmark.triangle.fill" size={10} tint={theme.color.danger} />
      <Text variant="caption" tint={theme.color.danger} style={{ lineHeight: 15 }}>
        {whole
          ? t('overlap.whole', { duration })
          : t('overlap.window', { range: formatRange(window.startMinute, window.endMinute), duration })}
      </Text>
    </Row>
  );
}
