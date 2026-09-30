import { formatDuration } from '@scheduler/core';
import { ScrollView } from 'react-native';
import { useTheme } from '@/theme';
import { Pressable, Text } from '@/ui';

const PRESETS = [15, 30, 45, 60, 90, 120];

interface Props {
  value: number;
  onChange: (durationMin: number) => void;
}

export function DurationChips({ value, onChange }: Props) {
  const theme = useTheme();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: theme.spacing.sm }}
    >
      {PRESETS.map((minutes) => {
        const selected = minutes === value;
        return (
          <Pressable
            key={minutes}
            haptic="selection"
            scaleOnPress
            onPress={() => onChange(minutes)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            style={{
              paddingHorizontal: 14,
              paddingVertical: 7,
              borderRadius: theme.radius.pill,
              backgroundColor: selected ? theme.color.accent : theme.color.surfaceSunken,
            }}
          >
            <Text variant="callout" tint={selected ? theme.color.onAccent : theme.color.text}>
              {formatDuration(minutes)}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
