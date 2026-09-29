import { Host, SegmentedButton, SingleChoiceSegmentedButtonRow, Text } from '@expo/ui/jetpack-compose';
import { useTheme } from '@/theme';
import type { SegmentedOption, SegmentedProps } from './Segmented.types';

export type { SegmentedOption, SegmentedProps };

/** Material 3 segmented buttons: the chosen segment takes a soft tint, labels stay on one line. */
export function Segmented<T extends string>({ options, value, onChange }: SegmentedProps<T>) {
  const theme = useTheme();
  const colors = {
    activeContainerColor: theme.color.accentSoft,
    activeContentColor: theme.color.accentText,
    activeBorderColor: theme.color.separator,
    inactiveContainerColor: theme.color.surface,
    inactiveContentColor: theme.color.text,
    inactiveBorderColor: theme.color.separator,
  };

  return (
    <Host matchContents={{ vertical: true }} colorScheme={theme.scheme} seedColor={theme.color.accent}>
      <SingleChoiceSegmentedButtonRow>
        {options.map((option) => (
          <SegmentedButton
            key={option.value}
            selected={option.value === value}
            onClick={() => onChange(option.value)}
            colors={colors}
          >
            <SegmentedButton.Label>
              <Text maxLines={1} overflow="ellipsis">
                {option.label}
              </Text>
            </SegmentedButton.Label>
          </SegmentedButton>
        ))}
      </SingleChoiceSegmentedButtonRow>
    </Host>
  );
}
