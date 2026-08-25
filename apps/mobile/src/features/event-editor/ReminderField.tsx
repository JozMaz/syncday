import { View } from 'react-native';
import type { ReminderSpec } from '@/db';
import { useTheme } from '@/theme';
import { FormBlock, Pressable, Row, Text } from '@/ui';
import { formatOffset, visibleOffsets } from './reminderOffsets';

interface Props {
  value: ReminderSpec[];
  onChange: (reminders: ReminderSpec[]) => void;
}

function Chip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();

  return (
    <Pressable haptic="selection" onPress={onPress} dimOnPress={false}>
      <View
        style={{
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.xs + 2,
          borderRadius: theme.radius.pill,
          backgroundColor: active ? theme.color.accentSoft : theme.color.surfaceSunken,
        }}
      >
        <Text
          variant="caption"
          tint={active ? theme.color.accentText : theme.color.textSecondary}
        >
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

export function ReminderField({ value, onChange }: Props) {
  const selected = new Set(
    value.filter((item) => item.anchor === 'start').map((item) => item.offsetMin),
  );

  const emit = (offsets: Iterable<number>) =>
    onChange(
      [...offsets]
        .sort((a, b) => a - b)
        .map((offsetMin) => ({ anchor: 'start' as const, offsetMin })),
    );

  const toggle = (offsetMin: number) => {
    const next = new Set(selected);
    if (next.has(offsetMin)) next.delete(offsetMin);
    else next.add(offsetMin);
    emit(next);
  };

  return (
    <FormBlock>
      <Row gap="sm" wrap>
        <Chip label="None" active={selected.size === 0} onPress={() => emit([])} />

        {visibleOffsets([...selected]).map((offsetMin) => (
          <Chip
            key={offsetMin}
            label={formatOffset(offsetMin)}
            active={selected.has(offsetMin)}
            onPress={() => toggle(offsetMin)}
          />
        ))}
      </Row>
    </FormBlock>
  );
}
