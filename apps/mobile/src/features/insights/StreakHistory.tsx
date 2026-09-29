import { addDays, progressOf, startOfIsoWeek, type LocalDate } from '@scheduler/core';
import { View } from 'react-native';
import type { HabitDay } from '@/hooks';
import { useTheme, withAlpha } from '@/theme';
import { Column, Icon, Row, Surface, Text } from '@/ui';

const WEEKS = 12;
const CELL = 12;

/** Twelve weeks of one habit, a column a week, each square as full as that day got. */
function Grid({ day, today }: { day: HabitDay; today: LocalDate }) {
  const theme = useTheme();
  const ramp = theme.ramp(day.habit.color);
  const firstWeek = addDays(startOfIsoWeek(today), -7 * (WEEKS - 1));

  return (
    <Row gap="xs">
      {Array.from({ length: WEEKS }, (_, week) => (
        <Column key={week} gap="xs">
          {Array.from({ length: 7 }, (_, weekday) => {
            const date = addDays(firstWeek, week * 7 + weekday);
            const future = date > today;
            const progress = progressOf(day.habit, day.totals.get(date) ?? 0);
            return (
              <View
                key={weekday}
                style={{
                  width: CELL,
                  height: CELL,
                  borderRadius: 3,
                  backgroundColor: future
                    ? 'transparent'
                    : progress > 0
                      ? withAlpha(ramp.base, 0.25 + progress * 0.75)
                      : theme.color.surfaceSunken,
                }}
              />
            );
          })}
        </Column>
      ))}
    </Row>
  );
}

export function StreakHistory({ days, today }: { days: HabitDay[]; today: LocalDate }) {
  const theme = useTheme();

  return (
    <Column gap="sm">
      {days.map((day) => (
        <Surface key={day.habit.id} radius="lg" style={{ padding: theme.spacing.lg, gap: theme.spacing.sm }}>
          <Row gap="sm" align="center">
            <Icon name={day.habit.symbol} size={14} tint={theme.ramp(day.habit.color).text} />
            <Text variant="headline" style={{ flex: 1 }}>
              {day.habit.name}
            </Text>
            {day.streak > 0 ? (
              <Row gap="xs" align="center">
                <Icon name="flame.fill" size={12} tint={theme.ramp('orange').base} />
                <Text variant="caption" tint={theme.ramp('orange').base}>
                  {day.streak}
                </Text>
              </Row>
            ) : null}
          </Row>
          <Grid day={day} today={today} />
        </Surface>
      ))}
    </Column>
  );
}
