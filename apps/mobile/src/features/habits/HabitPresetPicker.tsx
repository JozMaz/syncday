import { HABIT_PRESETS, type HabitDraft } from '@scheduler/core';
import { ScrollView } from 'react-native';
import { useTheme } from '@/theme';
import { Icon, Pressable, Row, Text } from '@/ui';

interface Props {
  selected: string;
  onPick: (preset: HabitDraft) => void;
}

export function HabitPresetPicker({ selected, onPick }: Props) {
  const theme = useTheme();

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <Row gap="sm">
        {HABIT_PRESETS.map((preset) => {
          const ramp = theme.ramp(preset.color);
          const active = preset.name === selected;
          return (
            <Pressable
              key={preset.name}
              haptic="selection"
              scaleOnPress
              dimOnPress={false}
              onPress={() => onPick(preset)}
              style={{
                borderRadius: theme.radius.pill,
                paddingHorizontal: 12,
                paddingVertical: 8,
                backgroundColor: active ? ramp.base : ramp.soft,
                borderWidth: 1,
                borderColor: active ? ramp.base : ramp.border,
              }}
            >
              <Row gap="xs" align="center">
                <Icon
                  name={preset.symbol}
                  size={14}
                  tint={active ? ramp.onBase : ramp.text}
                  effect="bounce"
                  trigger={active}
                />
                <Text variant="callout" tint={active ? ramp.onBase : ramp.text}>
                  {preset.name}
                </Text>
              </Row>
            </Pressable>
          );
        })}
      </Row>
    </ScrollView>
  );
}
