import type { DayReview } from '@scheduler/core';
import { View } from 'react-native';
import { useTheme } from '@/theme';
import { Column, Row, Surface, Text } from '@/ui';

const HEIGHT = 72;
const LETTER = new Intl.DateTimeFormat('en-US', { weekday: 'narrow', timeZone: 'UTC' });

/** Planned as the track, done as the fill, one bar per day. */
export function DayBars({ days }: { days: DayReview[] }) {
  const theme = useTheme();
  const most = Math.max(1, ...days.map((day) => day.total));
  const labels = days.length <= 7;

  return (
    <Surface radius="lg" style={{ padding: theme.spacing.lg }}>
      <Row gap={days.length > 14 ? 'xs' : 'sm'} align="flex-end" style={{ height: HEIGHT + (labels ? 18 : 0) }}>
        {days.map((day) => (
          <Column key={day.date} gap="xs" align="center" style={{ flex: 1 }}>
            <View
              style={{
                width: '100%',
                height: Math.max(4, (day.total / most) * HEIGHT),
                borderRadius: 4,
                backgroundColor: theme.color.surfaceSunken,
                justifyContent: 'flex-end',
                overflow: 'hidden',
              }}
            >
              <View
                style={{
                  height: day.total > 0 ? `${(day.done / day.total) * 100}%` : 0,
                  backgroundColor: theme.color.accent,
                }}
              />
            </View>
            {labels ? (
              <Text variant="caption" color="tertiary" style={{ fontSize: 10 }}>
                {LETTER.format(new Date(`${day.date}T00:00:00Z`))}
              </Text>
            ) : null}
          </Column>
        ))}
      </Row>
    </Surface>
  );
}
