import { maskHasWeekday, type Weekday } from '@scheduler/core';
import { View } from 'react-native';
import { useTheme } from '@/theme';
import { Pressable } from './Pressable';
import { Column, Row } from './Stack';
import { Text } from './Text';
import { describeWeekdays, LONG_NAMES, weekOrder } from './weekdayNames';

interface Props {
  value: number;
  onChange: (mask: number) => void;
  weekStart?: Weekday;
  /** A line under the chosen days explaining what they mean here. */
  hint?: string;
}

const MAX_DAY = 46;

/**
 * The days named in words above a row of round toggles, the way the system's
 * own schedules are set. At least one day always stays on: an empty week
 * would be a thing that never happens.
 */
export function DayPicker({ value, onChange, weekStart = 1, hint }: Props) {
  const theme = useTheme();

  const toggle = (day: Weekday) => {
    const next = value ^ (1 << day);
    if (next !== 0) onChange(next);
  };

  return (
    <Column gap="md">
      <Column gap="xs">
        <Text variant="headline">{describeWeekdays(value, weekStart)}</Text>
        {hint ? (
          <Text variant="callout" color="secondary">
            {hint}
          </Text>
        ) : null}
      </Column>

      <Row
        justify="space-between"
        style={{
          padding: theme.spacing.sm,
          gap: theme.spacing.xs,
          borderRadius: theme.radius.pill,
          backgroundColor: theme.color.surface,
        }}
      >
        {weekOrder(weekStart).map((day) => {
          const selected = maskHasWeekday(value, day);
          return (
            <Pressable
              key={day}
              haptic="selection"
              scaleOnPress
              dimOnPress={false}
              onPress={() => toggle(day)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={LONG_NAMES[day]}
              style={{ flex: 1, maxWidth: MAX_DAY }}
            >
              <View
                style={{
                  aspectRatio: 1,
                  borderRadius: theme.radius.pill,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: selected ? theme.color.accent : theme.color.surfaceSunken,
                }}
              >
                <Text variant="headline" tint={selected ? theme.color.onAccent : theme.color.text}>
                  {LONG_NAMES[day]![0]}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </Row>
    </Column>
  );
}
