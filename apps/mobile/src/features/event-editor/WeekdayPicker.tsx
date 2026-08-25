import { maskHasWeekday, type Weekday } from '@scheduler/core';
import { View } from 'react-native';
import { useTheme } from '@/theme';
import { Pressable, Row, Text } from '@/ui';

const LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const ORDER: Weekday[] = [1, 2, 3, 4, 5, 6, 0];

interface Props {
  value: number;
  onChange: (mask: number) => void;
}

export function WeekdayPicker({ value, onChange }: Props) {
  const theme = useTheme();

  return (
    <Row gap="xs" justify="space-between">
      {ORDER.map((weekday) => {
        const selected = maskHasWeekday(value, weekday);

        return (
          <Pressable
            key={weekday}
            haptic="selection"
            onPress={() => onChange(value ^ (1 << weekday))}
            style={{ flex: 1 }}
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
              <Text
                variant="caption"
                tint={selected ? theme.color.onAccent : theme.color.textSecondary}
              >
                {LABELS[weekday]}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </Row>
  );
}
