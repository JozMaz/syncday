import { SegmentedControl } from '@expo/ui/community/segmented-control';
import { useTheme } from '@/theme';
import type { SegmentedOption, SegmentedProps } from './Segmented.types';

export type { SegmentedOption, SegmentedProps };

export function Segmented<T extends string>({ options, value, onChange }: SegmentedProps<T>) {
  const theme = useTheme();
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );

  return (
    <SegmentedControl
      values={options.map((option) => option.label)}
      selectedIndex={selectedIndex}
      appearance={theme.scheme}
      tintColor={theme.color.accent}
      onChange={({ nativeEvent }) => {
        const next = options[nativeEvent.selectedSegmentIndex];
        if (next) onChange(next.value);
      }}
    />
  );
}
